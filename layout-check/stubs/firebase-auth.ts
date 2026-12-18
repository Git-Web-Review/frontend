// Stand-in for firebase/auth: one user, already signed in.
export type User = {
  uid: string;
  getIdToken: (force?: boolean) => Promise<string>;
};
export type Auth = { currentUser: User | null };

const user: User = { uid: "uid-1", getIdToken: async () => "token" };
const auth: Auth = { currentUser: user };

export const getAuth = () => auth;
export class GoogleAuthProvider {
  setCustomParameters() {}
}
export const onIdTokenChanged = (
  _auth: Auth,
  next: (user: User | null) => void,
) => {
  const timer = setTimeout(() => next(user), 0);
  return () => clearTimeout(timer);
};
export const signInWithPopup = async () => undefined;
export const signOut = async () => undefined;
