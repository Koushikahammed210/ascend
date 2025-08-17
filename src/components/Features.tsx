import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BookOpen, Leaf, Trophy, Target, Zap, Users } from "lucide-react";

const Features = () => {
  console.log("Features component is rendering");
  
  const features = [
    {
      icon: BookOpen,
      title: "Study Tracking",
      description: "Log your study sessions and earn XP for every 30 minutes of focused learning.",
      color: "text-blue-500"
    },
    {
      icon: Leaf,
      title: "Eco Activities",
      description: "Track sustainable actions and build eco-friendly habits while earning rewards.",
      color: "text-green-500"
    },
    {
      icon: Trophy,
      title: "Achievements",
      description: "Unlock badges and achievements as you progress in your learning and eco journey.",
      color: "text-yellow-500"
    },
    {
      icon: Target,
      title: "Goal Setting",
      description: "Set personal goals and track your progress with detailed analytics.",
      color: "text-purple-500"
    },
    {
      icon: Zap,
      title: "AI Tips",
      description: "Get personalized AI-powered tips to improve your study habits and sustainability.",
      color: "text-blue-600"
    },
    {
      icon: Users,
      title: "Community",
      description: "Connect with like-minded learners and eco-enthusiasts on your journey.",
      color: "text-green-600"
    }
  ];

  return (
    <div className="py-24 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-3xl font-bold text-gray-900 sm:text-4xl mb-4">
            Everything you need to
            <span className="bg-gradient-to-r from-blue-600 to-green-600 bg-clip-text text-transparent"> level up</span>
          </h2>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Transform your daily activities into an engaging game with powerful features 
            designed for students and eco-conscious individuals.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feature, index) => (
            <Card key={index} className="hover:shadow-lg transition-shadow duration-300">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <feature.icon className={`h-6 w-6 ${feature.color} mr-3`} />
                  {feature.title}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600">{feature.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Features;