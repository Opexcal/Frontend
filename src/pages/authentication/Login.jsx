// src/pages/authentication/Login.jsx
import { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from 'sonner';
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login,user, loading } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

// src/pages/authentication/Login.jsx
const handleSubmit = async (e) => {
  e.preventDefault();
  setIsLoading(true);
  
  try {
    const userData = await login({
      email: formData.email,
      password: formData.password,
    });
    
    // ✅ SUCCESS - Show toast
    toast.success("Welcome back! 👋", {
        description: `Logged in as ${userData.name}`,
      });
    
    // Navigate after short delay — platform admins go to their own portal
    setTimeout(() => {
      if (userData.isPlatformAdmin) {
        navigate("/platform", { replace: true });
        return;
      }
      const from = location.state?.from?.pathname || "/dashboard";
      navigate(from, { replace: true });
    }, 500);
    
  } catch (error) {
    // ✅ ERROR - Show toast
    console.error("Login error:", error);
    
    const errorMessage = 
      error?.message?.toLowerCase().includes("credentials") 
        ? "Invalid email or password"
        : error?.message || "Login failed. Please try again.";
    
    toast.error("Login Failed", {
        description: errorMessage,
      });
  } finally {
    setIsLoading(false);
  }
};

    useEffect(() => {
    if (!loading && user) {
      navigate(user.isPlatformAdmin ? "/platform" : "/dashboard", { replace: true });
    }
  }, [user, loading, navigate]);

    if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }
  return (
    <div className="w-full max-w-md animate-fade-in">
      <Card className="border-none shadow-none">
        <CardHeader className="text-center space-y-3">
          <CardTitle className="text-2xl font-display">Log in to your account</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-7">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="your@example.com"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                required
                disabled={isLoading}
                autoComplete="email"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  required
                  disabled={isLoading}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  disabled={isLoading}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Logging in...
                </>
              ) : (
                "Login"
              )}
            </Button>
          </form>

          <div className="mt-6 text-center space-y-2 text-md font-normal text-foreground">
            <p>
              Don't have an account yet?{" "}
              <Link to="/signup" className="hover:underline font-medium">
                Sign up
              </Link>
            </p>
            <p className="text-md text-foreground">
              Can't log in?{" "}
              <Link to="/forgot-password" className="hover:underline">
                Reset password
              </Link>
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Login;