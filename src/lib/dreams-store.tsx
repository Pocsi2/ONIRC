"use client";

import * as React from "react";
import { useAuthSession } from "@/lib/auth-store";
import { isPublicArchiveAvailable } from "@/lib/archive-state";
import { createDreamOperationCoordinator } from "@/lib/dream-operation-queue";
import { hueForId, slugifyDream, type Dream, type DreamDraft, type SavedDraft } from "@/lib/dreams";
import { clearAllLocalDreams, clearDraft, loadDraft, loadDreams, saveDraft, saveDreams, type PersistenceStatus } from "@/lib/dreams-repository";
import { normalizeDraft } from "@/lib/dreams-schema";

type LocalDreamState = {
  dreams: Dream[];
  isReady: boolean;
  persistence: PersistenceStatus;
  savedDraft: SavedDraft | null;
};

export type CloudSyncState = {
  status: "signed-out" | "ready" | "syncing" | "synced" | "error";
  message?: string;
  publicName?: string;
};

type DreamStoreValue = LocalDreamState & {
  addDream: (draft: DreamDraft) => Dream;
  updateDream: (id: string, draft: DreamDraft) => Dream | undefined;
  removeDream: (id: string) => Dream | undefined;
  restoreDream: (dream: Dream) => void;
  resetDreams: () => void;
  getDream: (id: string) => Dream | undefined;
  saveLocalDraft: (draft: DreamDraft) => void;
  clearLocalDraft: () => void;
  cloud: CloudSyncState;
  synchronizeWithCloud: () => Promise<void>;
  publishDream: (id: string, publicName: string) => Promise<boolean>;
  makeDreamPrivate: (id: string) => Promise<void>;
};

const emptyState: LocalDreamState = { dreams: [], isReady: false, persistence: { kind: "ready" }, savedDraft: null };
let currentState = emptyState;
let didLoad = false;
const listeners = new Set<() => void>();
const DreamStoreContext = React.createContext<DreamStoreValue | null>(null);

function notify() {
  listeners.forEach((listener) => listener());
}

function setState(next: LocalDreamState) {
  currentState = next;
  notify();
}

function ensureLoaded() {
  if (didLoad || typeof window === "undefined") return;
  didLoad = true;
  const result = loadDreams();
  currentState = { dreams: result.dreams, persistence: result.status, savedDraft: loadDraft(), isReady: true };
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  ensureLoaded();
  listener();

  function syncFromAnotherTab(event: StorageEvent) {
    if (event.key !== "onirc:dreams:v3") return;
    const result = loadDreams();
    setState({ ...currentState, dreams: result.dreams, persistence: result.status, isReady: true });
  }
  window.addEventListener("storage", syncFromAnotherTab);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", syncFromAnotherTab);
  };
}

function getClientSnapshot() {
  ensureLoaded();
  return currentState;
}

function idForDream(title: string) {
  return `${slugifyDream(title) || "sueno"}-${Date.now().toString(36)}`;
}

function makeDream(draft: DreamDraft, id: string, createdAt?: string): Dream {
  const clean = normalizeDraft(draft);
  const now = new Date().toISOString();
  return { id, ...clean, hue: hueForId(id), createdAt: createdAt ?? now, updatedAt: now, visibility: "private" };
}

export function DreamStoreProvider({ children }: { children: React.ReactNode }) {
  const state = React.useSyncExternalStore(subscribe, getClientSnapshot, () => emptyState);
  const { ready: authReady, user } = useAuthSession();
  const [cloud, setCloud] = React.useState<CloudSyncState>({ status: "signed-out" });
  const unsubscribeCloudRef = React.useRef<(() => void) | null>(null);
  const subscriptionTokenRef = React.useRef(0);
  const cloudSessionRef = React.useRef(0);
  const operationCoordinator = React.useMemo(() => createDreamOperationCoordinator(), []);

  const beginCloudSubscription = React.useCallback((userId: string) => {
    unsubscribeCloudRef.current?.();
    unsubscribeCloudRef.current = null;
    const token = subscriptionTokenRef.current + 1;
    subscriptionTokenRef.current = token;

    void import("@/lib/cloud-dreams")
      .then(({ subscribeToCloudDreams }) => subscribeToCloudDreams(
        userId,
        (cloudDreams) => {
          const local = getClientSnapshot().dreams;
          setState({ ...getClientSnapshot(), dreams: cloudDreams, persistence: saveDreams(cloudDreams), isReady: true });
          if (local.length !== cloudDreams.length) setCloud((currentCloud) => ({ ...currentCloud, status: "synced", message: "Datos sincronizados de forma privada." }));
        },
        () => setCloud((currentCloud) => ({ ...currentCloud, status: "error", message: "No se pudo actualizar la copia privada. Los datos locales siguen disponibles." })),
      ))
      .then((unsubscribe) => {
        if (subscriptionTokenRef.current === token) unsubscribeCloudRef.current = unsubscribe;
        else unsubscribe();
      })
      .catch(() => {
        if (subscriptionTokenRef.current === token) setCloud((currentCloud) => ({ ...currentCloud, status: "error", message: "No se pudo actualizar la copia privada. Los datos locales siguen disponibles." }));
      });
  }, []);

  const synchronizeWithCloud = React.useCallback(async () => {
    if (!user) return;
    setCloud((currentCloud) => ({ ...currentCloud, status: "syncing", message: "Sincronizando datos…" }));
    try {
      const { synchronizeDreams } = await import("@/lib/cloud-dreams");
      const result = await synchronizeDreams(user.uid, getClientSnapshot().dreams);
      setState({ ...getClientSnapshot(), dreams: result.dreams, persistence: saveDreams(result.dreams), isReady: true });
      beginCloudSubscription(user.uid);
      setCloud({
        status: "synced",
        publicName: cloud.publicName,
        message: result.conflicts
          ? `Datos sincronizados. Se detectaron ${result.conflicts} versión${result.conflicts === 1 ? "" : "es"} distinta${result.conflicts === 1 ? "" : "s"}.`
          : "Datos sincronizados de forma privada.",
      });
    } catch {
      setCloud((currentCloud) => ({ ...currentCloud, status: "error", message: "No se pudo sincronizar. Los datos locales siguen disponibles." }));
    }
  }, [beginCloudSubscription, cloud.publicName, user]);

  React.useEffect(() => {
    cloudSessionRef.current += 1;
    const session = cloudSessionRef.current;
    subscriptionTokenRef.current += 1;
    unsubscribeCloudRef.current?.();
    unsubscribeCloudRef.current = null;
    if (!authReady) return;

    let active = true;
    const timer = window.setTimeout(() => {
      if (!active) return;
      if (!user) {
        setCloud({ status: "signed-out" });
        return;
      }
      setCloud((currentCloud) => ({ ...currentCloud, status: "syncing", message: "Sincronizando datos…" }));
      void import("@/lib/cloud-dreams")
        .then(async ({ loadPublicName, synchronizeDreams }) => {
          const publicName = await loadPublicName(user.uid).catch(() => "");
          const result = await synchronizeDreams(user.uid, getClientSnapshot().dreams);
          if (!active || cloudSessionRef.current !== session) return;
          setState({ ...getClientSnapshot(), dreams: result.dreams, persistence: saveDreams(result.dreams), isReady: true });
          beginCloudSubscription(user.uid);
          setCloud({
            status: "synced",
            publicName,
            message: result.conflicts
              ? `Datos sincronizados. Se detectaron ${result.conflicts} versión${result.conflicts === 1 ? "" : "es"} distinta${result.conflicts === 1 ? "" : "s"}.`
              : "Datos sincronizados de forma privada.",
          });
        })
        .catch(() => {
          if (active && cloudSessionRef.current === session) setCloud({ status: "error", message: "No se pudo sincronizar. Los datos locales siguen disponibles." });
        });
    }, 0);

    return () => {
      active = false;
      window.clearTimeout(timer);
      cloudSessionRef.current += 1;
      subscriptionTokenRef.current += 1;
      unsubscribeCloudRef.current?.();
      unsubscribeCloudRef.current = null;
    };
  }, [authReady, beginCloudSubscription, user]);

  const addDream = React.useCallback((draft: DreamDraft) => {
    const dream = makeDream(draft, idForDream(draft.title));
    const dreams = [...getClientSnapshot().dreams, dream];
    setState({ ...getClientSnapshot(), dreams, persistence: saveDreams(dreams), isReady: true });
    if (user && cloud.status === "synced") {
      void operationCoordinator.run(dream.id, async () => {
        const { saveDreamToCloud } = await import("@/lib/cloud-dreams");
        await saveDreamToCloud(user.uid, dream);
      })
        .catch(() => setCloud({ status: "error", message: "El sueño quedó guardado localmente; la copia privada no se actualizó." }));
    }
    return dream;
  }, [cloud.status, operationCoordinator, user]);

  const updateDream = React.useCallback((id: string, draft: DreamDraft) => {
    const snapshot = getClientSnapshot();
    const current = snapshot.dreams.find((dream) => dream.id === id);
    if (!current) return undefined;
    const updated = { ...makeDream(draft, id, current.createdAt), hue: current.hue, visibility: current.visibility ?? "private" };
    const dreams = snapshot.dreams.map((dream) => (dream.id === id ? updated : dream));
    setState({ ...snapshot, dreams, persistence: saveDreams(dreams), isReady: true });
    if (user && cloud.status === "synced") {
      void operationCoordinator.run(id, async () => {
        const { saveDreamToCloud } = await import("@/lib/cloud-dreams");
        await saveDreamToCloud(user.uid, updated);
      })
        .catch(() => setCloud({ status: "error", message: "El cambio quedó guardado localmente; la copia privada no se actualizó." }));
    }
    return updated;
  }, [cloud.status, operationCoordinator, user]);

  const removeDream = React.useCallback((id: string) => {
    const snapshot = getClientSnapshot();
    const current = snapshot.dreams.find((dream) => dream.id === id);
    if (!current) return undefined;
    const dreams = snapshot.dreams.filter((dream) => dream.id !== id);
    setState({ ...snapshot, dreams, persistence: saveDreams(dreams), isReady: true });
    if (user && cloud.status === "synced") {
      operationCoordinator.rememberVisibility(id, current.visibility ?? "private");
      void operationCoordinator.run(id, async () => {
        if (operationCoordinator.isPublic(id)) {
          if (!isPublicArchiveAvailable) throw new Error("El archivo público está en preparación.");
          const { unpublishDreamThroughArchive } = await import("@/lib/public-archive");
          await unpublishDreamThroughArchive(id);
          operationCoordinator.rememberVisibility(id, "private");
        }
        const { deleteDreamFromCloud } = await import("@/lib/cloud-dreams");
        await deleteDreamFromCloud(user.uid, id);
      }).catch(() => setCloud({ status: "error", message: "El borrado se aplicó localmente; la copia privada no se actualizó." }));
    }
    return current;
  }, [cloud.status, operationCoordinator, user]);

  const restoreDream = React.useCallback((dream: Dream) => {
    const snapshot = getClientSnapshot();
    // Deleting a published memory retires its public projection first. Undo
    // restores the private source only; re-sharing remains an explicit choice.
    const restored = dream.visibility === "public"
      ? { ...dream, visibility: "private" as const, updatedAt: new Date().toISOString() }
      : dream;
    const dreams = snapshot.dreams.some((item) => item.id === restored.id) ? snapshot.dreams : [...snapshot.dreams, restored];
    setState({ ...snapshot, dreams, persistence: saveDreams(dreams), isReady: true });
    if (user && cloud.status === "synced") {
      void operationCoordinator.run(restored.id, async () => {
        const { saveDreamToCloud } = await import("@/lib/cloud-dreams");
        await saveDreamToCloud(user.uid, restored);
      })
        .catch(() => setCloud({ status: "error", message: "La restauración se aplicó localmente; la copia privada no se actualizó." }));
    }
  }, [cloud.status, operationCoordinator, user]);

  const publishDream = React.useCallback(async (id: string, publicName: string) => {
    if (!user || cloud.status !== "synced") return false;
    if (!isPublicArchiveAvailable) throw new Error("El archivo público está en preparación.");
    const snapshot = getClientSnapshot();
    const current = snapshot.dreams.find((dream) => dream.id === id);
    if (!current) return false;
    if (current.visibility === "public") return true;
    const cleanName = publicName.trim().slice(0, 32);
    if (cleanName.length < 2) return false;
    const published = { ...current, visibility: "public" as const, updatedAt: new Date().toISOString() };
    return operationCoordinator.run(id, async () => {
      try {
        const [{ saveDreamToCloud }, { publishDreamThroughArchive }] = await Promise.all([
          import("@/lib/cloud-dreams"),
          import("@/lib/public-archive"),
        ]);
        // Publishing immediately after creation must not race the asynchronous
        // private sync. The trusted Worker can only project an existing source.
        await saveDreamToCloud(user.uid, current);
        await publishDreamThroughArchive(id, cleanName);
        operationCoordinator.rememberVisibility(id, "public");
        const latest = getClientSnapshot();
        const dreams = latest.dreams.map((dream) => dream.id === id ? { ...dream, visibility: published.visibility, updatedAt: published.updatedAt } : dream);
        setState({ ...latest, dreams, persistence: saveDreams(dreams), isReady: true });
        setCloud((currentCloud) => ({ ...currentCloud, publicName: cleanName }));
        return true;
      } catch {
        const message = "No se pudo publicar el sueño. Sigue siendo privado.";
        setCloud((currentCloud) => ({ ...currentCloud, status: "error", message }));
        throw new Error(message);
      }
    });
  }, [cloud.status, operationCoordinator, user]);

  const makeDreamPrivate = React.useCallback(async (id: string) => {
    if (!user || cloud.status !== "synced") return;
    if (!isPublicArchiveAvailable) throw new Error("El archivo público está en preparación.");
    const snapshot = getClientSnapshot();
    const current = snapshot.dreams.find((dream) => dream.id === id);
    if (!current || current.visibility !== "public") return;
    const privateDream = { ...current, visibility: "private" as const, updatedAt: new Date().toISOString() };
    return operationCoordinator.run(id, async () => {
      try {
        const { unpublishDreamThroughArchive } = await import("@/lib/public-archive");
        await unpublishDreamThroughArchive(id);
        operationCoordinator.rememberVisibility(id, "private");
        const latest = getClientSnapshot();
        const dreams = latest.dreams.map((dream) => dream.id === id ? { ...dream, visibility: privateDream.visibility, updatedAt: privateDream.updatedAt } : dream);
        setState({ ...latest, dreams, persistence: saveDreams(dreams), isReady: true });
      } catch {
        const message = "No se pudo retirar la publicación. El sueño sigue público hasta que se confirme el cambio.";
        setCloud((currentCloud) => ({ ...currentCloud, status: "error", message }));
        throw new Error(message);
      }
    });
  }, [cloud.status, operationCoordinator, user]);

  const resetDreams = React.useCallback(() => {
    clearAllLocalDreams();
    setState({ dreams: [], savedDraft: null, isReady: true, persistence: { kind: "ready", message: "Datos locales borrados." } });
  }, []);

  const saveLocalDraft = React.useCallback((draft: DreamDraft) => {
    const savedDraft = { ...normalizeDraft(draft), updatedAt: new Date().toISOString() };
    saveDraft(savedDraft);
    setState({ ...getClientSnapshot(), savedDraft });
  }, []);

  const clearLocalDraft = React.useCallback(() => {
    clearDraft();
    setState({ ...getClientSnapshot(), savedDraft: null });
  }, []);

  const value = React.useMemo(
    () => ({ ...state, addDream, updateDream, removeDream, restoreDream, resetDreams, getDream: (id: string) => state.dreams.find((dream) => dream.id === id), saveLocalDraft, clearLocalDraft, cloud, synchronizeWithCloud, publishDream, makeDreamPrivate }),
    [addDream, clearLocalDraft, cloud, makeDreamPrivate, publishDream, removeDream, resetDreams, restoreDream, saveLocalDraft, state, synchronizeWithCloud, updateDream],
  );

  return <DreamStoreContext.Provider value={value}>{children}</DreamStoreContext.Provider>;
}

export function useDreamStore() {
  const context = React.useContext(DreamStoreContext);
  if (!context) throw new Error("useDreamStore must be used inside DreamStoreProvider");
  return context;
}
