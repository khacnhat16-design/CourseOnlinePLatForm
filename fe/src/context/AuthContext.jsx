import { createContext, useState, useEffect, useRef } from 'react';
import { supabase } from '../config/supabase.js';

export const AuthContext = createContext(null);

const STORAGE_KEY = 'courseonline_auth_user';

export function AuthProvider({ children }) {
  // Đọc profile đã cache từ localStorage
  const [user, setUser] = useState(() => {
    try {
      const cached = localStorage.getItem(STORAGE_KEY);
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  });

  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(false); // Không block UI bằng spinner toàn trang
  const currentUserRef = useRef(user);

  useEffect(() => {
    currentUserRef.current = user;
  }, [user]);

  const saveUserSafely = (newUserObj) => {
    if (!newUserObj) {
      currentUserRef.current = null;
      setUser(null);
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch {}
      return;
    }

    const prev = currentUserRef.current;
    // So sánh dữ liệu - Nếu không thay đổi thì GIỮ NGUYÊN OBJECT REFERENCE để không trigger re-render hoặc useEffect ở các trang
    if (
      prev &&
      prev.id === newUserObj.id &&
      prev.email === newUserObj.email &&
      prev.full_name === newUserObj.full_name &&
      prev.role === newUserObj.role
    ) {
      return; // Giữ nguyên reference
    }

    currentUserRef.current = newUserObj;
    setUser(newUserObj);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(newUserObj));
    } catch (e) {
      console.error('Lỗi lưu profile:', e);
    }
  };

  const loadUserProfile = async (authUser) => {
    if (!authUser?.id) return;
    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', authUser.id)
        .maybeSingle();

      const isAdmin = profile?.role === 'admin';
      const defaultName = isAdmin ? 'Quản trị viên' : 'Học viên';
      const userObj = {
        id: authUser.id,
        email: authUser.email,
        full_name: profile?.full_name?.trim() || authUser.user_metadata?.full_name?.trim() || defaultName,
        avatar_url: profile?.avatar_url || '',
        role: profile?.role || 'user',
        status: profile?.status || 'active',
      };

      saveUserSafely(userObj);
      return userObj;
    } catch (err) {
      console.warn('Lỗi tải profile từ DB:', err);
      if (!currentUserRef.current) {
        saveUserSafely({
          id: authUser.id,
          email: authUser.email,
          full_name: 'Học viên',
          role: 'user',
          status: 'active',
        });
      }
    }
  };

  useEffect(() => {
    let mounted = true;

    async function initAuth() {
      try {
        const { data: { session: currentSession } } = await supabase.auth.getSession();
        if (!mounted) return;
        setSession(currentSession);

        if (currentSession?.user) {
          await loadUserProfile(currentSession.user);
        } else {
          saveUserSafely(null);
        }
      } catch (err) {
        console.error('Lỗi khởi tạo Auth:', err);
      }
    }

    initAuth();

    // Lắng nghe auth state change
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, newSession) => {
      if (!mounted) return;

      // Khi người dùng đăng xuất rõ ràng
      if (event === 'SIGNED_OUT') {
        setSession(null);
        saveUserSafely(null);
        return;
      }

      setSession(newSession);

      // Khi session có user, tải profile nhưng không bao giờ wipe user cũ nếu token refresh
      if (newSession?.user) {
        await loadUserProfile(newSession.user);
      }
    });

    return () => {
      mounted = false;
      subscription?.unsubscribe();
    };
  }, []);

  const logout = async () => {
    try {
      await supabase.auth.signOut();
    } catch (e) {
      console.error('Lỗi đăng xuất:', e);
    } finally {
      saveUserSafely(null);
      setSession(null);
    }
  };

  const updateProfile = async ({ fullName, avatarUrl }) => {
    if (!currentUserRef.current?.id) return;
    try {
      const updates = {};
      if (fullName !== undefined) updates.full_name = fullName;
      if (avatarUrl !== undefined) updates.avatar_url = avatarUrl;

      const { error } = await supabase
        .from('profiles')
        .update(updates)
        .eq('id', currentUserRef.current.id);

      if (error) throw error;

      const updated = {
        ...currentUserRef.current,
        ...updates,
      };
      saveUserSafely(updated);
      return updated;
    } catch (err) {
      console.error('Lỗi cập nhật profile:', err);
      throw err;
    }
  };

  return (
    <AuthContext.Provider value={{ user, session, loading, logout, updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
}
