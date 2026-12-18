import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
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

/**
 * Customer branding for the top bar. The logo is served behind the auth
 * guard, so it cannot be used as a plain `src` and is fetched as a blob like
 * the profile images.
 */
export function BrandingProvider({ children }: { children: ReactNode }) {
  const { idToken } = useAuth();
  const [branding, setBranding] = useState<Branding | null>(null);
  const [logoSrc, setLogoSrc] = useState("");
  const [loaded, setLoaded] = useState(false);
  // The logo version whose fetch failed: not loading any more, none to show.
  const [failedLogo, setFailedLogo] = useState("");

  const reloadBranding = useCallback(async () => {
    if (!idToken) {
      setBranding(null);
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

  useEffect(() => {
    let objectUrl = "";
    let cancelled = false;

    const loadLogo = async () => {
      if (!logoUpdatedAt || !idToken) {
        setLogoSrc("");
        return;
      }

      try {
        const blob = await apiRequestBlob("/branding/logo", idToken);
        const nextObjectUrl = URL.createObjectURL(blob);
        if (cancelled) {
          URL.revokeObjectURL(nextObjectUrl);
          return;
        }

        objectUrl = nextObjectUrl;
        setLogoSrc(objectUrl);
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
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [idToken, logoUpdatedAt]);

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
