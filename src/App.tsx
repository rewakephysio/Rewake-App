import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { onAuthStateChanged, User } from 'firebase/auth';
import { useState, useEffect } from 'react';
import { auth, db } from './firebase';
import { doc, getDocFromCache, getDocFromServer } from 'firebase/firestore';

// Pages
import Home from './pages/Home';
import About from './pages/About';
import Physios from './pages/Physios';
import BookAppointment from './pages/BookAppointment';
import Contact from './pages/Contact';
import AdminLogin from './pages/AdminLogin';
import AdminDashboard from './pages/AdminDashboard';
import CaseStudy from './pages/CaseStudy';
import { showCaseStudy } from './data/content';
import Navbar from './components/Navbar';
import ScrollToTop from './components/ScrollToTop';
import BottomNav from './components/BottomNav';
import Footer from './components/Footer';
import { Toaster } from 'sonner';
import { MotionConfig } from 'motion/react';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Test Firestore connection
    const testConnection = async () => {
      try {
        await getDocFromServer(doc(db, '_connection_test_', 'test'));
      } catch (error: any) {
        if (error.message?.includes('the client is offline')) {
          console.error("Firestore connection failed: The client is offline. Please check your Firebase configuration.");
        }
        // Other errors are expected if the doc doesn't exist or permissions are denied, 
        // but it still confirms the client is "online".
      }
    };
    testConnection();

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      console.log("Auth state changed:", user ? `Logged in as ${user.email}` : "Logged out");
      setUser(user);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-paper gap-4">
        <div className="animate-spin rounded-full h-12 w-12 border-[3px] border-primary-100 border-t-primary-600"></div>
        <p className="text-sm font-semibold text-ink-400">Loading Rewake…</p>
      </div>
    );
  }

  return (
    <Router basename={import.meta.env.BASE_URL}>
      <ScrollToTop />
      <MotionConfig reducedMotion="user">
      <div className="flex flex-col min-h-screen bg-paper font-sans">
        <Navbar user={user} />
        <main className="flex-grow pb-16 lg:pb-0">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<About />} />
            <Route path="/physios" element={<Physios />} />
            <Route path="/book" element={<BookAppointment />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/case-study" element={showCaseStudy ? <CaseStudy /> : <Navigate to="/" replace />} />
            <Route path="/work/rewake-physio" element={showCaseStudy ? <CaseStudy /> : <Navigate to="/" replace />} />
            <Route path="/admin/login" element={<AdminLogin user={user} />} />
            <Route 
              path="/admin/*" 
              element={user ? <AdminDashboard user={user} /> : <Navigate to="/admin/login" />} 
            />
          </Routes>
        </main>
        <BottomNav />
        <Footer />
        <Toaster position="top-center" richColors />
      </div>
      </MotionConfig>
    </Router>
  );
}
