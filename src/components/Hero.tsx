import { Button } from "@/components/ui/button";
import { ArrowRight, Star, Zap, Target, Users } from "lucide-react";
import { useState } from "react";
import { AuthDialog } from "./auth/AuthDialog";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";

const Hero = () => {
  console.log("Hero component is rendering");
  
  const [authDialogOpen, setAuthDialogOpen] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();

  const handleStartJourney = () => {
    if (user) {
      navigate('/dashboard');
    } else {
      setAuthDialogOpen(true);
    }
  };

  return (
    <div className="relative overflow-hidden bg-gradient-to-br from-blue-50 via-white to-green-50 min-h-screen">
      <div className="relative mx-auto max-w-7xl px-6 py-24 sm:py-32 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <div className="mb-8 inline-flex items-center rounded-full bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-lg">
            🚀 Free Forever • No Bank Card Required
          </div>
          
          <h1 className="text-4xl font-bold tracking-tight text-gray-900 sm:text-6xl mb-6">
            Level Up Your Life with
            <span className="block bg-gradient-to-r from-blue-600 to-green-600 bg-clip-text text-transparent"> Ascend</span>
          </h1>
          
          <p className="mt-6 text-xl leading-8 text-gray-700 max-w-3xl mx-auto">
            The gamified app that transforms your daily activities into an epic journey. 
            Earn XP, unlock achievements, and get AI-powered tips for studying and sustainability.
          </p>
          
          <div className="mt-10 flex items-center justify-center gap-x-6">
            <Button 
              className="bg-blue-600 text-white hover:bg-blue-700 hover:scale-105 transition-all duration-200 shadow-lg text-lg px-8 py-3"
              onClick={handleStartJourney}
              size="lg"
            >
              {user ? 'Go to Dashboard' : 'Start Your Journey'}
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
            <Button variant="outline" className="text-gray-900 hover:text-blue-600 hover:border-blue-600 text-lg px-6 py-3">
              Watch Demo
            </Button>
          </div>

          <div className="mt-20 grid grid-cols-2 gap-8 sm:grid-cols-4">
            <div className="text-center bg-white rounded-xl p-6 shadow-md hover:shadow-lg transition-shadow">
              <div className="flex items-center justify-center mb-3">
                <div className="bg-yellow-100 p-3 rounded-full">
                  <Star className="h-6 w-6 text-yellow-600" />
                </div>
              </div>
              <div className="text-3xl font-bold text-gray-900 mb-1">10 XP</div>
              <div className="text-sm text-gray-600 font-medium">Per 30 minutes</div>
            </div>
            <div className="text-center bg-white rounded-xl p-6 shadow-md hover:shadow-lg transition-shadow">
              <div className="flex items-center justify-center mb-3">
                <div className="bg-blue-100 p-3 rounded-full">
                  <Zap className="h-6 w-6 text-blue-600" />
                </div>
              </div>
              <div className="text-3xl font-bold text-gray-900 mb-1">100 XP</div>
              <div className="text-sm text-gray-600 font-medium">Per level up</div>
            </div>
            <div className="text-center bg-white rounded-xl p-6 shadow-md hover:shadow-lg transition-shadow">
              <div className="flex items-center justify-center mb-3">
                <div className="bg-green-100 p-3 rounded-full">
                  <Target className="h-6 w-6 text-green-600" />
                </div>
              </div>
              <div className="text-3xl font-bold text-gray-900 mb-1">50 XP</div>
              <div className="text-sm text-gray-600 font-medium">Streak bonus</div>
            </div>
            <div className="text-center bg-white rounded-xl p-6 shadow-md hover:shadow-lg transition-shadow">
              <div className="flex items-center justify-center mb-3">
                <div className="bg-purple-100 p-3 rounded-full">
                  <Users className="h-6 w-6 text-purple-600" />
                </div>
              </div>
              <div className="text-3xl font-bold text-gray-900 mb-1">∞</div>
              <div className="text-sm text-gray-600 font-medium">Possibilities</div>
            </div>
          </div>
        </div>
      </div>

      <AuthDialog open={authDialogOpen} onOpenChange={setAuthDialogOpen} />
    </div>
  );
};

export default Hero;