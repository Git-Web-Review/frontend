import {
  onIdTokenChanged,
  signInWithPopup,
  signOut,
  type User as FirebaseUser,
} from "firebase/auth";
import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { apiRequest, ApiClientError } from "../api/client";
import type { ApiError, CurrentUser } from "../types/api";
import { firebaseAuth, isFirebaseConfigured, oauthProvider } from "./firebase";

type AuthContextValue = {
  firebaseUser: FirebaseUser | null;
  currentUser: CurrentUser | null;
  idToken: string | null;
  loading: boolean;
  error: ApiError | null;
  signIn: () => Promise<void>;
  signOutUser: () => Promise<void>;
  refreshCurrentUser: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

// The last signed-in profile, so a returning user gets the app at once
// instead of a splash screen while Firebase restores the session and /me
// answers. Display only: the API still checks every request's token.
const SESSION_KEY = "currentUser";

type CachedSession = { uid: string; user: CurrentUser };

const readSession = (): CachedSession | null => {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY) ?? "null");
  } catch {
    return null;
  }
};

const forgetSession = () => localStorage.removeItem(SESSION_KEY);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [cachedSession] = useState(readSession);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(
    cachedSession?.user ?? null,
  );
  const [idToken, setIdToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(!cachedSession);
  const [error, setError] = useState<ApiError | null>(null);
  const loadedUidRef = useRef<string | null>(null);

  const loadCurrentUser = async (user: FirebaseUser) => {
    const token = await user.getIdToken();
    setIdToken(token);
    const me = await apiRequest<CurrentUser>("/me", token);
    setCurrentUser(me);
    loadedUidRef.current = user.uid;
    localStorage.setItem(
      SESSION_KEY,
      JSON.stringify({ uid: user.uid, user: me } satisfies CachedSession),
    );
  };

  useEffect(() => {
    if (!firebaseAuth) {
      forgetSession();
      setCurrentUser(null);
      setLoading(false);
      return;
    }

    // onIdTokenChanged also fires when Firebase silently refreshes the
    // ID token, keeping the token used by API calls always valid.
    return onIdTokenChanged(firebaseAuth, (user) => {
      setFirebaseUser(user);
      setError(null);

      if (!user) {
        forgetSession();
        setCurrentUser(null);
        setIdToken(null);
        loadedUidRef.current = null;
        setLoading(false);
        return;
      }

      if (loadedUidRef.current === user.uid) {
        // Same user, refreshed token: just propagate the new token.
        void user.getIdToken().then(setIdToken);
        return;
      }

      // The cached profile of this same account stays on screen while /me
      // refreshes it; any other account waits for its own profile.
      if (readSession()?.uid !== user.uid) {
        setCurrentUser(null);
        setLoading(true);
      }
      void loadCurrentUser(user)
        .catch((unknownError: unknown) => {
          if (unknownError instanceof ApiClientError) {
            setError(unknownError.apiError);
          } else if (unknownError instanceof Error) {
            setError({ code: "UNKNOWN_ERROR", message: unknownError.message });
          }
          forgetSession();
          setCurrentUser(null);
          loadedUidRef.current = null;
        })
        .finally(() => setLoading(false));
    });
  }, []);

  const signIn = async () => {
    if (!firebaseAuth || !isFirebaseConfigured) {
      setError({ code: "UNKNOWN_ERROR", message: "Firebase is not configured" });
      return;
    }

    setError(null);
    await signInWithPopup(firebaseAuth, oauthProvider);
  };

  const signOutUser = async () => {
    if (firebaseAuth) {
      await signOut(firebaseAuth);
    }
    forgetSession();
    setCurrentUser(null);
    setIdToken(null);
    loadedUidRef.current = null;
  };

  const refreshCurrentUser = async () => {
    if (!firebaseUser) {
      return;
    }

    await loadCurrentUser(firebaseUser);
  };

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        currentUser,
        idToken,
        loading,
        error,
        signIn,
        signOutUser,
        refreshCurrentUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}