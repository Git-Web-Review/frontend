// Stand-in for firebase/app: the layout check runs without Firebase.
export type FirebaseApp = object;
export const initializeApp = (): FirebaseApp => ({});
