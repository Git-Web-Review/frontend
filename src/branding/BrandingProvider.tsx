import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { apiRequest, apiRequestBlob } from "../api/client";
import { useAuth } from "../auth/AuthProvider";
import type { Branding } from "../types/api";

type BrandingContextValue = {
  /** Custom name set by the admins, or null when the default name applies. */
  appName: string | null;
  /** Object URL of the uploaded logo, empty when there is none. */
  logoSrc: string;
  /** False until the branding first answers: name and logo are unknown. */
  loaded: boolean;
  /** True while the uploaded logo is being fetched. */
  logoLoading: boolean;
  reloadBranding: () => Promise<void>;
};

const BrandingContext = createContext<BrandingContextValue | null>(null);

// The last branding seen, so the top bar shows the right name and logo at
// once on the next visit instead of placeholders that then change size.
const CACHE_KEY = "branding";

type CachedBranding = {
  branding: Branding;
  /** The logo as a data URL, empty when there is none. */
  logoSrc: string;
};

const readCache = (): CachedBranding | null => {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY) ?? "null");
  } catch {
    return null;
  }
};

const writeCache = (value: CachedBranding) => {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(value));
  } catch {
    // A logo too big for the storage quota: it is fetched on each visit.
  }
};

const dataUrlOf = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

/**
 * Customer branding for the top bar. The logo is served behind the auth
 * guard, so it cannot be used as a plain `src`: it is fetched as a blob and
 * kept as a data URL, cached with the name for the next visit.
 */
export function BrandingProvider({ children }: { children: ReactNode }) {
  const { idToken } = useAuth();
  const [cache] = useState(readCache);
  const [branding, setBranding] = useState<Branding | null>(
    cache?.branding ?? null,
  );
  const [logoSrc, setLogoSrc] = useState(cache?.logoSrc ?? "");
  const [loaded, setLoaded] = useState(!!cache);
  // The logo version whose fetch failed: not loading any more, none to show.
  const [failedLogo, setFailedLogo] = useState("");

  const reloadBranding = useCallback(async () => {
    if (!idToken) {
      return;
    }

    try {
      setBranding(await apiRequest<Branding>("/branding", idToken));
    } catch {
      setBranding(null);
    }
    setLoaded(true);
  }, [idToken]);

  useEffect(() => {
    void reloadBranding();
  }, [reloadBranding]);

  const logoUpdatedAt = branding?.logo?.updatedAt ?? "";
  // The logo version shown, so a reload of the same logo fetches nothing.
  const shownLogoRef = useRef({
    updatedAt: cache?.branding.logo?.updatedAt ?? "",
    src: cache?.logoSrc ?? "",
  });

  useEffect(() => {
    let cancelled = false;

    const loadLogo = async () => {
      if (!idToken || !branding) {
        return;
      }
      if (!logoUpdatedAt) {
        shownLogoRef.current = { updatedAt: "", src: "" };
        setLogoSrc("");
        writeCache({ branding, logoSrc: "" });
        return;
      }
      if (logoUpdatedAt === shownLogoRef.current.updatedAt) {
        writeCache({ branding, logoSrc: shownLogoRef.current.src });
        return;
      }

      try {
        const nextLogoSrc = await dataUrlOf(
          await apiRequestBlob("/branding/logo", idToken),
        );
        if (!cancelled) {
          shownLogoRef.current = { updatedAt: logoUpdatedAt, src: nextLogoSrc };
          setLogoSrc(nextLogoSrc);
          writeCache({ branding, logoSrc: nextLogoSrc });
        }
      } catch {
        if (!cancelled) {
          setLogoSrc("");
          setFailedLogo(logoUpdatedAt);
        }
      }
    };

    void loadLogo();

    return () => {
      cancelled = true;
    };
  }, [idToken, branding, logoUpdatedAt]);

  return (
    <BrandingContext.Provider
      value={{
        appName: branding?.appName ?? null,
        logoSrc,
        loaded,
        logoLoading:
          !!logoUpdatedAt && !logoSrc && failedLogo !== logoUpdatedAt,
        reloadBranding,
      }}
    >
      {children}
    </BrandingContext.Provider>
  );
}

export function useBranding() {
  const context = useContext(BrandingContext);
  if (!context) {
    throw new Error("useBranding must be used inside BrandingProvider");
  }

  return context;
}
