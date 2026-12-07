import { useState } from 'react';
import { signInWithPopup, GoogleAuthProvider, User } from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { Navigate } from 'react-router-dom';
import { LogIn, Loader2, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { asset } from '../lib/utils';
import { isAdminEmail } from '../data/content';

interface AdminLoginProps {
  user: User | null;
}

export default function AdminLogin({ user }: AdminLoginProps) {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (user) {
    return <Navigate to="/admin" />;
  }

  const handleLogin = async () => {
    setLoading(true);
    setErrorMsg(null);
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    
    try {
      console.log("Starting Google login popup...");
      const result = await signInWithPopup(auth, provider);
      const user = result.user;
      console.log("Login successful:", user.email, "Verified:", user.emailVerified);
      
      // Ensure user document exists in Firestore
      const userDocRef = doc(db, 'users', user.uid);
      let userDoc;
      try {
        userDoc = await getDoc(userDocRef);
        console.log("User doc exists:", userDoc.exists());
      } catch (err: any) {
        console.error("Error fetching user doc:", err);
        throw new Error(`Permission error while checking user profile: ${err.message}`);
      }
      
      try {
        if (!userDoc.exists()) {
          console.log("Creating new user doc...");
          await setDoc(userDocRef, {
            email: user.email,
            displayName: user.displayName,
            photoURL: user.photoURL,
            role: isAdminEmail(user.email) ? 'admin' : 'user',
            createdAt: serverTimestamp(),
            lastLogin: serverTimestamp()
          });
        } else {
          console.log("Updating existing user doc...");
          await setDoc(userDocRef, {
            lastLogin: serverTimestamp(),
            // Ensure role is admin if it is an admin email
            ...(isAdminEmail(user.email) ? { role: 'admin' } : {})
          }, { merge: true });
        }
        console.log("User doc updated successfully");
      } catch (err: any) {
        console.error("Error updating user doc:", err);
        throw new Error(`Permission error while updating user profile: ${err.message}`);
      }

      // Check if user is the designated admin
      if (!isAdminEmail(user.email)) {
        setErrorMsg("Login successful, but this account is not an admin account. You may have limited access to the dashboard.");
        toast.warning("Limited access: not an admin account.");
      } else {
        console.log("Admin logged in successfully.");
        toast.success("Welcome back, Admin!");
      }
    } catch (error: any) {
      console.error("Detailed Login error:", error);
      let message = "Failed to login. Please try again.";
      if (error.code === 'auth/popup-blocked') {
        message = "Login popup was blocked by your browser. Please allow popups for this site.";
      } else if (error.code === 'auth/unauthorized-domain') {
        message = `Sign-in isn't enabled for ${window.location.hostname} yet. In the Firebase Console, go to Authentication → Settings → Authorized domains and add "${window.location.hostname}".`;
      } else if (error.code === 'auth/cancelled-popup-request') {
        message = "Login was cancelled.";
      } else if (error.message) {
        message = `Login error: ${error.message}`;
      }
      setErrorMsg(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4">
      <div className="max-w-md w-full bg-white p-10 md:p-12 rounded-4xl shadow-xl border border-ink-100 text-center">
        <img
          src={asset('logo-mark.png')}
          alt="Rewake Physio & Rehab"
          className="h-20 w-auto mx-auto mb-8"
        />
        <h1 className="font-display text-3xl font-semibold text-ink-900 mb-3">Admin Portal</h1>
        <p className="text-ink-500 mb-10 leading-relaxed">
          Access the management dashboard to handle bookings, physios, and clinic slots.
        </p>

        {errorMsg && (
          <div className="mb-8 p-4 bg-danger-50 border border-danger-600/20 rounded-xl text-danger-700 text-sm flex items-start text-left">
            <AlertCircle className="h-5 w-5 mr-3 flex-shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <button
          onClick={handleLogin}
          disabled={loading}
          className="w-full bg-ink-900 text-white px-8 py-4 rounded-full font-bold hover:bg-ink-800 active:scale-[0.99] transition-all flex items-center justify-center group disabled:opacity-50"
        >
          {loading ? (
            <Loader2 className="h-5 w-5 animate-spin mr-2" />
          ) : (
            <>
              <LogIn className="mr-3 h-5 w-5 group-hover:translate-x-1 transition-transform" />
              Sign in with Google
            </>
          )}
        </button>

        <p className="mt-8 text-xs text-ink-400">
          Only authorized personnel can access the admin dashboard.
        </p>
      </div>
    </div>
  );
}
