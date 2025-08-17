import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  BookOpen, 
  Leaf, 
  Target, 
  Zap, 
  Award,
  ChevronRight,
  Clock,
  TrendingUp
} from 'lucide-react';

interface UserStats {
  totalXp: number;
  level: number;
  streak: number;
  ecoActionsThisWeek: number;
  monthlyProgress: number;
}

interface RecommendationsProps {
  stats: UserStats | null;
  onOpenModal: (type: 'study' | 'eco' | 'progress') => void;
}

interface Recommendation {
  id: string;
  title: string;
  description: string;
  category: 'study' | 'eco' | 'streak' | 'level';
  priority: 'high' | 'medium' | 'low';
  action: string;
  icon: React.ElementType;
  estimatedXP?: number;
  estimatedTime?: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
}

export const Recommendations: React.FC<RecommendationsProps> = ({ stats, onOpenModal }) => {
  const generateRecommendations = (): Recommendation[] => {
    if (!stats) return [];

    const recommendations: Recommendation[] = [];
    const { level, streak, ecoActionsThisWeek, monthlyProgress } = stats;

    // Study recommendations based on level
    if (level <= 3) {
      recommendations.push({
        id: 'study-beginner',
        title: 'Start with focused 15-minute sessions',
        description: 'Build your study habit with short, manageable sessions',
        category: 'study',
        priority: 'high',
        action: 'Start Session',
        icon: BookOpen,
        estimatedXP: 15,
        estimatedTime: '15 min',
        difficulty: 'beginner'
      });
    } else if (level <= 7) {
      recommendations.push({
        id: 'study-intermediate',
        title: 'Challenge yourself with 45-minute deep work',
        description: 'Level up your focus with extended study periods',
        category: 'study',
        priority: 'medium',
        action: 'Start Session',
        icon: BookOpen,
        estimatedXP: 45,
        estimatedTime: '45 min',
        difficulty: 'intermediate'
      });
    } else {
      recommendations.push({
        id: 'study-advanced',
        title: 'Master new technologies',
        description: 'Explore advanced topics to maximize your growth',
        category: 'study',
        priority: 'medium',
        action: 'Start Session',
        icon: BookOpen,
        estimatedXP: 60,
        estimatedTime: '60+ min',
        difficulty: 'advanced'
      });
    }

    // Eco recommendations based on activity level
    if (ecoActionsThisWeek === 0) {
      recommendations.push({
        id: 'eco-starter',
        title: 'Start small - try 1 eco action today',
        description: 'Begin your sustainability journey with a simple action',
        category: 'eco',
        priority: 'high',
        action: 'Log Action',
        icon: Leaf,
        estimatedXP: 10,
        estimatedTime: '5 min',
        difficulty: 'beginner'
      });
    } else if (ecoActionsThisWeek < 5) {
      recommendations.push({
        id: 'eco-challenge',
        title: 'Weekly Challenge: Save 5kg CO2',
        description: 'Take on bigger sustainability challenges this week',
        category: 'eco',
        priority: 'medium',
        action: 'Accept Challenge',
        icon: Target,
        estimatedXP: 25,
        estimatedTime: '15 min',
        difficulty: 'intermediate'
      });
    } else {
      recommendations.push({
        id: 'eco-advanced',
        title: 'Become an Eco Champion',
        description: 'Lead by example with advanced eco initiatives',
        category: 'eco',
        priority: 'medium',
        action: 'Start Initiative',
        icon: Award,
        estimatedXP: 50,
        estimatedTime: '30 min',
        difficulty: 'advanced'
      });
    }

    // Streak maintenance
    if (streak === 0) {
      recommendations.push({
        id: 'streak-start',
        title: 'Build your first streak',
        description: 'Start a learning habit that will compound over time',
        category: 'streak',
        priority: 'high',
        action: 'Start Today',
        icon: Zap,
        estimatedXP: 20,
        estimatedTime: '10 min',
        difficulty: 'beginner'
      });
    } else if (streak < 7) {
      recommendations.push({
        id: 'streak-maintain',
        title: 'Reach your 7-day milestone',
        description: `You're ${7 - streak} days away from a week streak!`,
        category: 'streak',
        priority: 'high',
        action: 'Keep Going',
        icon: Zap,
        estimatedXP: 15,
        estimatedTime: '15 min',
        difficulty: 'beginner'
      });
    } else if (streak >= 7 && streak < 30) {
      recommendations.push({
        id: 'streak-extend',
        title: 'Push towards a 30-day streak',
        description: 'You\'re building an amazing habit - keep the momentum!',
        category: 'streak',
        priority: 'medium',
        action: 'Continue',
        icon: TrendingUp,
        estimatedXP: 30,
        estimatedTime: '20 min',
        difficulty: 'intermediate'
      });
    }

    // Monthly progress boost
    if (monthlyProgress < 50) {
      recommendations.push({
        id: 'progress-boost',
        title: 'Boost your monthly progress',
        description: 'You need more activities to reach your monthly goal',
        category: 'level',
        priority: 'medium',
        action: 'Plan Activities',
        icon: Target,
        estimatedXP: 25,
        estimatedTime: '25 min',
        difficulty: 'beginner'
      });
    }

    // Sort by priority and return top 4
    return recommendations
      .sort((a, b) => {
        const priorityOrder = { high: 3, medium: 2, low: 1 };
        return priorityOrder[b.priority] - priorityOrder[a.priority];
      })
      .slice(0, 4);
  };

  const recommendations = generateRecommendations();

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'bg-red-100 text-red-700';
      case 'medium': return 'bg-yellow-100 text-yellow-700';
      case 'low': return 'bg-green-100 text-green-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'beginner': return 'bg-green-100 text-green-700';
      case 'intermediate': return 'bg-blue-100 text-blue-700';
      case 'advanced': return 'bg-purple-100 text-purple-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const handleRecommendationAction = (recommendation: Recommendation) => {
    if (recommendation.category === 'study') {
      onOpenModal('study');
    } else if (recommendation.category === 'eco') {
      onOpenModal('eco');
    } else {
      onOpenModal('progress');
    }
  };

  if (!stats) return null;

  return (
    <Card className="mt-8">
      <CardHeader>
        <CardTitle className="flex items-center">
          <Target className="h-5 w-5 text-ascend-purple mr-2" />
          Personalized Recommendations
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {recommendations.map((rec) => (
            <Card key={rec.id} className="border border-gray-200 hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center">
                    <rec.icon className="h-5 w-5 text-ascend-purple mr-2" />
                    <h4 className="font-medium text-sm">{rec.title}</h4>
                  </div>
                  <Badge className={`text-xs ${getPriorityColor(rec.priority)}`}>
                    {rec.priority}
                  </Badge>
                </div>
                
                <p className="text-xs text-gray-600 mb-3">{rec.description}</p>
                
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-2">
                    <Badge className={`text-xs ${getDifficultyColor(rec.difficulty)}`}>
                      {rec.difficulty}
                    </Badge>
                    {rec.estimatedTime && (
                      <div className="flex items-center text-xs text-gray-500">
                        <Clock className="h-3 w-3 mr-1" />
                        {rec.estimatedTime}
                      </div>
                    )}
                  </div>
                  {rec.estimatedXP && (
                    <div className="flex items-center text-xs text-ascend-purple">
                      <Award className="h-3 w-3 mr-1" />
                      +{rec.estimatedXP} XP
                    </div>
                  )}
                </div>
                
                <Button 
                  size="sm" 
                  className="w-full gradient-ascend text-white"
                  onClick={() => handleRecommendationAction(rec)}
                >
                  {rec.action}
                  <ChevronRight className="h-3 w-3 ml-1" />
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
        
        {recommendations.length === 0 && (
          <div className="text-center py-8">
            <Target className="h-12 w-12 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500">Keep up the great work! More recommendations will appear as you progress.</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};