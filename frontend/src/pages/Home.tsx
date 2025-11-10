import { Link } from "react-router-dom";
import { Calendar, Users, Trophy, ArrowRight, Clock, MapPin, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useState, useEffect } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "@/lib/firebase";
import EventCard from "@/components/EventCard";
import { events } from "@/data/events";
import heroCampus from "@/assets/hero-campus.jpg";

const Home = () => {
  const [user, setUser] = useState<any>(null);
  const [registeredEvents, setRegisteredEvents] = useState<any[]>([]);
  const [upcomingEvents, setUpcomingEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const trendingEvents = events.slice(0, 3);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (u) {
        fetchUserEvents();
      } else {
        setRegisteredEvents([]);
        setUpcomingEvents([]);
        setLoading(false);
      }
    });
    return () => unsub();
  }, []);

  const fetchUserEvents = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        setLoading(false);
        return;
      }

      const [profileRes, eventsRes] = await Promise.all([
        fetch('/api/users/profile', {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        fetch('/api/events', {
          headers: { 'Authorization': `Bearer ${token}` }
        })
      ]);

      if (profileRes.ok) {
        const profileData = await profileRes.json();
        setRegisteredEvents(profileData.registeredEvents || []);
      }

      if (eventsRes.ok) {
        const eventsData = await eventsRes.json();
        const upcoming = eventsData.events.filter((event: any) => {
          const eventDate = new Date(event.date);
          return eventDate > new Date() && event.isRegistered;
        }).slice(0, 3);
        setUpcomingEvents(upcoming);
      }
    } catch (error) {
      console.error('Failed to fetch user events:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative h-[600px] md:h-[700px] flex items-center justify-center overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${heroCampus})` }}
        >
          <div className="absolute inset-0 gradient-hero"></div>
        </div>
        <div className="relative z-10 text-center px-4 animate-fade-in-up">
          <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold text-primary-foreground mb-6 leading-tight">
            Discover Amazing
            <br />
            <span className="text-accent">Campus Events</span>
          </h1>
          <p className="text-lg md:text-xl text-primary-foreground/90 mb-8 max-w-2xl mx-auto">
            Join exciting events, connect with fellow students, and make unforgettable memories on campus
          </p>
          <Link to="/events">
            <Button variant="hero" size="lg" className="group">
              View Events
              <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
            </Button>
          </Link>
        </div>
        <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-background to-transparent"></div>
      </section>

      {/* Stats Section */}
      <section className="py-16 bg-muted/30">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto">
            <div className="text-center animate-fade-in">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-4">
                <Calendar className="h-8 w-8 text-primary" />
              </div>
              <div className="text-4xl font-bold text-primary mb-2">150+</div>
              <div className="text-muted-foreground">Amazing Events</div>
            </div>
            <div className="text-center animate-fade-in" style={{ animationDelay: "0.1s" }}>
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-secondary/10 mb-4">
                <Users className="h-8 w-8 text-secondary" />
              </div>
              <div className="text-4xl font-bold text-secondary mb-2">25+</div>
              <div className="text-muted-foreground">Student Clubs</div>
            </div>
            <div className="text-center animate-fade-in" style={{ animationDelay: "0.2s" }}>
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-accent/10 mb-4">
                <Trophy className="h-8 w-8 text-accent" />
              </div>
              <div className="text-4xl font-bold text-accent mb-2">3000+</div>
              <div className="text-muted-foreground">Happy Students</div>
            </div>
          </div>
        </div>
      </section>

      {/* User Dashboard Section - Only show if logged in */}
      {user && (
        <section className="py-16 bg-gradient-to-br from-primary/5 to-accent/5">
          <div className="container mx-auto px-4">
            <div className="text-center mb-12">
              <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
                Welcome back, <span className="text-primary">{user.displayName || user.email?.split('@')[0]}</span>!
              </h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                Here's what's happening with your events
              </p>
            </div>

            {loading ? (
              <div className="flex justify-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-6xl mx-auto">
                {/* Upcoming Registered Events */}
                <Card className="border-primary/20 shadow-lg">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Clock className="h-5 w-5 text-primary" />
                      Upcoming Events
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {upcomingEvents.length === 0 ? (
                      <div className="text-center py-8">
                        <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                        <p className="text-muted-foreground mb-4">No upcoming events registered</p>
                        <Link to="/events">
                          <Button size="sm">Browse Events</Button>
                        </Link>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {upcomingEvents.map((event) => (
                          <div key={event.id} className="flex items-center gap-4 p-4 rounded-lg bg-muted/50 hover:bg-muted/70 transition-colors">
                            <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center">
                              <Calendar className="h-6 w-6 text-white" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <h3 className="font-semibold truncate">{event.title}</h3>
                              <div className="flex items-center gap-4 text-sm text-muted-foreground mt-1">
                                <div className="flex items-center gap-1">
                                  <Clock className="h-3 w-3" />
                                  {new Date(event.date).toLocaleDateString()}
                                </div>
                                <div className="flex items-center gap-1">
                                  <MapPin className="h-3 w-3" />
                                  {event.venue}
                                </div>
                              </div>
                            </div>
                            <Badge variant="secondary">{event.category}</Badge>
                          </div>
                        ))}
                        <Link to="/profile?tab=events">
                          <Button variant="outline" size="sm" className="w-full">
                            View All My Events
                          </Button>
                        </Link>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Recent Registrations */}
                <Card className="border-accent/20 shadow-lg">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Trophy className="h-5 w-5 text-accent" />
                      Recent Registrations
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {registeredEvents.length === 0 ? (
                      <div className="text-center py-8">
                        <Trophy className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                        <p className="text-muted-foreground mb-4">No events registered yet</p>
                        <Link to="/events">
                          <Button size="sm" variant="outline">Explore Events</Button>
                        </Link>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {registeredEvents.slice(0, 3).map((event) => (
                          <div key={event.id} className="flex items-center gap-4 p-4 rounded-lg bg-muted/50 hover:bg-muted/70 transition-colors">
                            <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-accent to-secondary flex items-center justify-center">
                              <User className="h-6 w-6 text-white" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <h3 className="font-semibold truncate">{event.title}</h3>
                              <div className="flex items-center gap-4 text-sm text-muted-foreground mt-1">
                                <span>{event.club}</span>
                                <Badge 
                                  variant={event.registration_status === 'attended' ? 'default' : 'secondary'}
                                  className="text-xs"
                                >
                                  {event.registration_status}
                                </Badge>
                              </div>
                            </div>
                          </div>
                        ))}
                        <Link to="/profile?tab=events">
                          <Button variant="outline" size="sm" className="w-full">
                            View All Registrations
                          </Button>
                        </Link>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Trending Events */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12 animate-fade-in">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
              {user ? 'Discover More' : 'Popular'} <span className="text-secondary">Events</span>
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              {user ? 'Find new events to join and expand your campus experience' : 'Join these exciting events and be part of our vibrant campus community'}
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-6xl mx-auto">
            {trendingEvents.map((event, index) => (
              <div
                key={event.id}
                className="animate-fade-in-up"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <EventCard {...event} />
              </div>
            ))}
          </div>
          <div className="text-center mt-12">
            <Link to="/events">
              <Button variant="outline" size="lg">
                View All Events
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
