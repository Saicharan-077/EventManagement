import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { User, Calendar, Download, Bell, Award } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { auth, storage } from "@/lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";

interface UserProfile {
  id: number;
  email: string;
  name: string;
  role: string;
  profile_image?: string;
  created_at: string;
}

interface RegisteredEvent {
  id: number;
  title: string;
  date: string;
  club: string;
  venue: string;
  registration_status: string;
  certificate_downloaded: boolean;
}

interface Notification {
  id: number;
  title: string;
  message: string;
  type: string;
  read: boolean;
  created_at: string;
}

interface ProfileData {
  user: UserProfile;
  registeredEvents: RegisteredEvent[];
  notifications: Notification[];
}

const Profile = () => {
  const [profileData, setProfileData] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      if (!u) {
        navigate('/login');
        return;
      }
      fetchProfile(u.uid);
    });
    return () => unsub();
  }, [navigate]);

  const fetchProfile = async (_uid?: string) => {
    try {
      const token = localStorage.getItem('token');
      if (!token) throw new Error('Login required');
      const resp = await fetch('http://localhost:5000/api/users/profile', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.message || 'Failed to load profile');
      setProfileData({
        user: data.user,
        registeredEvents: (data.registeredEvents || []).map((e: any) => ({
          id: e.id,
          title: e.title,
          date: e.date,
          club: e.club,
          venue: e.venue,
          registration_status: e.registration_status,
          certificate_downloaded: !!e.certificate_downloaded,
        })),
        notifications: data.notifications || []
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
      navigate('/login');
    } finally {
      setLoading(false);
    }
  };

  const downloadCertificate = async (eventId: number, eventTitle: string) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:5000/api/users/certificate/${eventId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to download certificate');
      }

      // For now, just show a success; CertificateGenerator handles rendering elsewhere
      toast({
        title: "Certificate Downloaded",
        description: `Certificate for "${eventTitle}" retrieved successfully`,
      });

      // Refresh profile to update certificate_downloaded status
      fetchProfile();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const markNotificationAsRead = async (notificationId: number) => {
    try {
      const token = localStorage.getItem('token');
      if (!token) throw new Error('Login required');
      const resp = await fetch(`http://localhost:5000/api/users/notifications/${notificationId}/read`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!resp.ok) {
        const d = await resp.json().catch(() => ({} as any));
        throw new Error(d.message || 'Failed to mark as read');
      }
      toast({ title: "Updated", description: "Notification marked as read" });
      fetchProfile();
    } catch (err: any) {
      toast({ title: 'Error', description: err.message || 'Failed to update', variant: 'destructive' });
    }
  };

  const handleProfileImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const user = auth.currentUser;
    if (!user) return;
    try {
      const r = ref(storage, `profiles/${user.uid}`);
      await uploadBytes(r, file);
      const url = await getDownloadURL(r);
      // update backend profile with new image
      const token = localStorage.getItem('token');
      if (token) {
        await fetch('http://localhost:5000/auth/profile', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify({ name: user.displayName || undefined, profile_image: url })
        });
      }
      await fetchProfile(user.uid);
      toast({ title: "Profile updated", description: "Photo uploaded successfully" });
    } catch (err: any) {
      toast({ title: "Error", description: err.message || 'Failed to upload', variant: 'destructive' });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!profileData) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Failed to load profile data</p>
      </div>
    );
  }

  const { user, registeredEvents, notifications } = profileData;

  return (
    <>
      <Navigation />
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5 py-12 px-4">
        <div className="max-w-6xl mx-auto space-y-8">
          {/* User Info Card */}
          <Card className="border-primary/30 shadow-xl">
            <CardHeader>
              <div className="flex items-center space-x-4">
                <div className="w-16 h-16 bg-gradient-to-br from-primary to-accent rounded-full flex items-center justify-center">
                  <User className="h-8 w-8 text-white" />
                </div>
                <div>
                  <CardTitle className="text-2xl">{user.name}</CardTitle>
                  <CardDescription>{user.email}</CardDescription>
                  <Badge variant="secondary" className="mt-2">candidate</Badge>
                  <div className="mt-3">
                    <input type="file" accept="image/*" onChange={handleProfileImageChange} />
                  </div>
                </div>
              </div>
            </CardHeader>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Registered Events */}
            <Card className="border-primary/30 shadow-xl">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Calendar className="h-5 w-5" />
                  <span>Registered Events</span>
                </CardTitle>
                <CardDescription>
                  Events you've registered for
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {registeredEvents.length === 0 ? (
                  <p className="text-muted-foreground">No registered events yet</p>
                ) : (
                  registeredEvents.map((event) => (
                    <div key={event.id} className="border rounded-lg p-4 space-y-2">
                      <div className="flex justify-between items-start">
                        <div>
                          <h3 className="font-semibold">{event.title}</h3>
                          <p className="text-sm text-muted-foreground">
                            {event.club} • {event.venue}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {new Date(event.date).toLocaleDateString()}
                          </p>
                        </div>
                        <Badge
                          variant={event.registration_status === 'attended' ? 'default' : 'secondary'}
                        >
                          {event.registration_status}
                        </Badge>
                      </div>
                      {event.registration_status === 'attended' && (
                        <Button
                          size="sm"
                          onClick={() => downloadCertificate(event.id, event.title)}
                          className="w-full"
                          disabled={event.certificate_downloaded}
                        >
                          <Download className="h-4 w-4 mr-2" />
                          {event.certificate_downloaded ? 'Certificate Downloaded' : 'Download Certificate'}
                        </Button>
                      )}
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            {/* Notifications */}
            <Card className="border-primary/30 shadow-xl">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Bell className="h-5 w-5" />
                  <span>Notifications</span>
                </CardTitle>
                <CardDescription>
                  Recent notifications and updates
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {notifications.length === 0 ? (
                  <p className="text-muted-foreground">No notifications</p>
                ) : (
                  notifications.map((notification) => (
                    <div
                      key={notification.id}
                      className={`border rounded-lg p-4 space-y-2 ${
                        !notification.read ? 'bg-primary/5 border-primary/50' : ''
                      }`}
                    >
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <h3 className="font-semibold">{notification.title}</h3>
                          <p className="text-sm text-muted-foreground">
                            {notification.message}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            {new Date(notification.created_at).toLocaleDateString()}
                          </p>
                        </div>
                        {!notification.read && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => markNotificationAsRead(notification.id)}
                          >
                            Mark as Read
                          </Button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
};

export default Profile;
