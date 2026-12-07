
import { createContext, useContext, useEffect, useState } from "react";

import {
    GoogleAuthProvider,
    signInWithPopup,
    signOut,
    onAuthStateChanged
} from "firebase/auth";

import { auth } from "../firebase";
import { api } from "../api/api";

const AuthContext = createContext();

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (import.meta.env.DEV) {
            window.getFirebaseToken = async () => {
                const currentUser = auth.currentUser;

                if (!currentUser) {
                    throw new Error("Please login first");
                }

                return await currentUser.getIdToken(true);
            };
        }

        return () => {
            delete window.getFirebaseToken;
        };
    }, []);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(
            auth,
            async (currentUser) => {
                setUser(currentUser);
                setProfile(null);

                if (currentUser) {
                    try {
                        const userProfile = await api("/users/check");
                        setProfile(userProfile);
                    } catch (error) {
                        console.error("Backend user sync failed:", error);
                    }
                }

                setLoading(false);
            }
        );

        return () => unsubscribe();
    }, []);

    const loginWithGoogle = async () => {
        const provider = new GoogleAuthProvider();

        try {
            await signInWithPopup(auth, provider);
        } catch (error) {
            console.error("Login error:", error);
            throw error;
        }
    };

    const logout = async () => {
        try {
            await signOut(auth);
            setUser(null);
            setProfile(null);
        } catch (error) {
            console.error("Logout error:", error);
            throw error;
        }
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                profile,
                role: profile?.role || "customer",
                loading,
                loginWithGoogle,
                logout
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    return useContext(AuthContext);
}
