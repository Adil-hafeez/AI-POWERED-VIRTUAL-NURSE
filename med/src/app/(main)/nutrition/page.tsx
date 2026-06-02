"use client";

import { useState, useEffect } from "react";
import { Apple, Plus, TrendingUp, TrendingDown, Target, Droplets, Zap, AlertCircle, Search, Clock, Flame, Brain, Heart, Utensils, Calendar, BarChart3, Lightbulb, Settings, Bell, Award, ChefHat, Dumbbell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface Food {
  id: string;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  sugar: number;
  category: "breakfast" | "lunch" | "dinner" | "snack";
  glycemicIndex?: number;
  vitamins?: string[];
  minerals?: string[];
  allergens?: string[];
  servingSize?: string;
  brand?: string;
  barcode?: string;
}

interface Meal {
  id: string;
  foods: Food[];
  timestamp: Date;
  type: "breakfast" | "lunch" | "dinner" | "snack";
  totalCalories: number;
  totalProtein: number;
  totalCarbs: number;
  totalFat: number;
  recipe?: Recipe;
  mood?: "great" | "good" | "neutral" | "poor";
  energy?: "high" | "medium" | "low";
}

interface Recipe {
  id: string;
  name: string;
  ingredients: Food[];
  instructions: string[];
  prepTime: number;
  cookTime: number;
  servings: number;
  difficulty: "easy" | "medium" | "hard";
  cuisine: string;
  tags: string[];
}

interface DailyGoals {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  water: number;
  fiber: number;
  vitamins?: Record<string, number>;
  minerals?: Record<string, number>;
}

interface WaterIntake {
  id: string;
  amount: number;
  timestamp: Date;
  type?: "glass" | "bottle" | "meal" | "workout";
}

interface DietaryProfile {
  preferences: string[];
  restrictions: string[];
  allergies: string[];
  goals: "weight_loss" | "muscle_gain" | "maintenance" | "athletic" | "health";
  activityLevel: "sedentary" | "light" | "moderate" | "active" | "very_active";
  age: number;
  gender: "male" | "female" | "other";
  height: number; // cm
  weight: number; // kg
  targetWeight?: number; // kg
}

interface NutritionInsight {
  type: "recommendation" | "warning" | "achievement" | "tip";
  title: string;
  description: string;
  priority: "high" | "medium" | "low";
  actionable: boolean;
}

interface WeeklyTrend {
  week: string;
  avgCalories: number;
  avgProtein: number;
  avgCarbs: number;
  avgFat: number;
  avgWater: number;
  nutritionScore: number;
}

export default function NutritionPage() {
  // Enhanced state management
  const [activeTab, setActiveTab] = useState("overview");
  const [meals, setMeals] = useState<Meal[]>([]);
  const [waterIntake, setWaterIntake] = useState<WaterIntake[]>([]);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [showMealForm, setShowMealForm] = useState(false);
  const [showWaterForm, setShowWaterForm] = useState(false);
  const [showRecipeForm, setShowRecipeForm] = useState(false);
  const [showProfileForm, setShowProfileForm] = useState(false);
  const [selectedMealType, setSelectedMealType] = useState<"breakfast" | "lunch" | "dinner" | "snack">("breakfast");
  
  // Search and AI features
  const [foodSearchQuery, setFoodSearchQuery] = useState("");
  const [recipeSearchQuery, setRecipeSearchQuery] = useState("");
  const [aiRecommendations, setAiRecommendations] = useState<NutritionInsight[]>([]);
  const [weeklyTrends, setWeeklyTrends] = useState<WeeklyTrend[]>([]);
  const [hydrationReminders, setHydrationReminders] = useState(true);
  
  // Profile and preferences
  const [dietaryProfile, setDietaryProfile] = useState<DietaryProfile>({
    preferences: [],
    restrictions: [],
    allergies: [],
    goals: "maintenance",
    activityLevel: "moderate",
    age: 30,
    gender: "male",
    height: 175,
    weight: 70
  });
  
  const [newMeal, setNewMeal] = useState({
    foods: [{ name: "", calories: "", protein: "", carbs: "", fat: "", fiber: "", sugar: "" }],
    type: "breakfast" as "breakfast" | "lunch" | "dinner" | "snack",
    mood: "neutral" as "great" | "good" | "neutral" | "poor",
    energy: "medium" as "high" | "medium" | "low"
  });

  const [waterAmount, setWaterAmount] = useState("250");
  const [waterType, setWaterType] = useState<"glass" | "bottle" | "meal" | "workout">("glass");
  
  const [dailyGoals, setDailyGoals] = useState<DailyGoals>({
    calories: 2000,
    protein: 50,
    carbs: 250,
    fat: 65,
    water: 2000,
    fiber: 25
  });

  // Enhanced food database with more nutrients
  const foodDatabase = [
    { 
      id: "1",
      name: "Apple", calories: 95, protein: 0.5, carbs: 25, fat: 0.3, fiber: 4.4, sugar: 19,
      glycemicIndex: 38, vitamins: ["C", "A"], minerals: ["Potassium"], allergens: [],
      servingSize: "1 medium (182g)", category: "snack" as const
    },
    { 
      id: "2",
      name: "Banana", calories: 105, protein: 1.3, carbs: 27, fat: 0.4, fiber: 3.1, sugar: 14,
      glycemicIndex: 51, vitamins: ["B6", "C"], minerals: ["Potassium", "Magnesium"], allergens: [],
      servingSize: "1 medium (118g)", category: "snack" as const
    },
    { 
      id: "3",
      name: "Chicken Breast", calories: 165, protein: 31, carbs: 0, fat: 3.6, fiber: 0, sugar: 0,
      glycemicIndex: 0, vitamins: ["B3", "B6"], minerals: ["Phosphorus", "Selenium"], allergens: [],
      servingSize: "100g", category: "lunch" as const
    },
    { 
      id: "4",
      name: "Brown Rice", calories: 216, protein: 5, carbs: 45, fat: 1.8, fiber: 3.5, sugar: 0.7,
      glycemicIndex: 68, vitamins: ["B1", "B6"], minerals: ["Manganese", "Magnesium"], allergens: ["gluten"],
      servingSize: "1 cup (195g)", category: "lunch" as const
    },
    { 
      id: "5",
      name: "Broccoli", calories: 55, protein: 3.7, carbs: 11, fat: 0.6, fiber: 2.6, sugar: 1.5,
      glycemicIndex: 15, vitamins: ["C", "K", "A"], minerals: ["Potassium", "Iron"], allergens: [],
      servingSize: "1 cup (91g)", category: "dinner" as const
    },
    { 
      id: "6",
      name: "Greek Yogurt", calories: 100, protein: 17, carbs: 6, fat: 0.7, fiber: 0, sugar: 6,
      glycemicIndex: 11, vitamins: ["B12"], minerals: ["Calcium", "Phosphorus"], allergens: ["dairy"],
      servingSize: "1 cup (227g)", category: "breakfast" as const
    },
    { 
      id: "7",
      name: "Salmon", calories: 208, protein: 20, carbs: 0, fat: 13, fiber: 0, sugar: 0,
      glycemicIndex: 0, vitamins: ["D", "B12"], minerals: ["Omega-3", "Selenium"], allergens: ["fish"],
      servingSize: "100g", category: "dinner" as const
    },
    { 
      id: "8",
      name: "Sweet Potato", calories: 103, protein: 2.3, carbs: 24, fat: 0.1, fiber: 3.8, sugar: 4.2,
      glycemicIndex: 45, vitamins: ["A", "C"], minerals: ["Potassium", "Manganese"], allergens: [],
      servingSize: "1 medium (128g)", category: "dinner" as const
    },
    { 
      id: "9",
      name: "Spinach", calories: 23, protein: 2.9, carbs: 3.6, fat: 0.4, fiber: 2.2, sugar: 0.4,
      glycemicIndex: 15, vitamins: ["K", "A", "Folate"], minerals: ["Iron", "Magnesium"], allergens: [],
      servingSize: "1 cup (30g)", category: "dinner" as const
    },
    { 
      id: "10",
      name: "Quinoa", calories: 120, protein: 4.4, carbs: 21, fat: 1.9, fiber: 2.8, sugar: 0.9,
      glycemicIndex: 35, vitamins: ["B", "E"], minerals: ["Iron", "Magnesium"], allergens: [],
      servingSize: "1 cup (185g)", category: "lunch" as const
    }
  ];

  // Sample recipes
  const sampleRecipes: Recipe[] = [
    {
      id: "1",
      name: "Protein Power Bowl",
      ingredients: [
        foodDatabase[2], // Chicken
        foodDatabase[9], // Quinoa
        foodDatabase[4]  // Broccoli
      ],
      instructions: [
        "Cook quinoa according to package directions",
        "Season and grill chicken breast",
        "Steam broccoli until tender",
        "Combine in bowl with your favorite seasonings"
      ],
      prepTime: 10,
      cookTime: 20,
      servings: 2,
      difficulty: "easy",
      cuisine: "Healthy",
      tags: ["high-protein", "low-carb", "meal-prep"]
    },
    {
      id: "2", 
      name: "Energy Breakfast Smoothie",
      ingredients: [
        foodDatabase[1], // Banana
        foodDatabase[6], // Greek Yogurt
        foodDatabase[0]  // Apple
      ],
      instructions: [
        "Add all ingredients to blender",
        "Blend until smooth",
        "Add ice if desired",
        "Serve immediately"
      ],
      prepTime: 5,
      cookTime: 0,
      servings: 1,
      difficulty: "easy",
      cuisine: "Breakfast",
      tags: ["quick", "protein", "breakfast"]
    }
  ];

  // Initialize sample data
  useEffect(() => {
    setRecipes(sampleRecipes);
    generateAIRecommendations();
    calculateWeeklyTrends();
  }, []);

  // Calculate BMR and daily calories based on profile
  const calculateBMR = () => {
    const { age, gender, height, weight, activityLevel } = dietaryProfile;
    let bmr: number;
    
    if (gender === "male") {
      bmr = 88.362 + (13.397 * weight) + (4.799 * height) - (5.677 * age);
    } else {
      bmr = 447.593 + (9.247 * weight) + (3.098 * height) - (4.330 * age);
    }

    const activityMultipliers = {
      sedentary: 1.2,
      light: 1.375,
      moderate: 1.55,
      active: 1.725,
      very_active: 1.9
    };

    return Math.round(bmr * activityMultipliers[activityLevel]);
  };

  // Generate personalized AI recommendations
  const generateAIRecommendations = () => {
    const totals = calculateTodayTotals();
    const recommendations: NutritionInsight[] = [];

    // Protein recommendations
    if (totals.protein < dailyGoals.protein * 0.8) {
      recommendations.push({
        type: "recommendation",
        title: "Increase Protein Intake",
        description: `You're ${Math.round(dailyGoals.protein - totals.protein)}g short of your protein goal. Try adding chicken, fish, or Greek yogurt to your next meal.`,
        priority: "high",
        actionable: true
      });
    }

    // Water recommendations
    if (totals.water < dailyGoals.water * 0.5) {
      recommendations.push({
        type: "warning",
        title: "Hydration Alert",
        description: `You've only had ${totals.water}ml of water today. Aim for ${dailyGoals.water}ml to stay properly hydrated.`,
        priority: "high",
        actionable: true
      });
    }

    // Fiber recommendations
    if (totals.fiber < dailyGoals.fiber * 0.7) {
      recommendations.push({
        type: "tip",
        title: "Boost Your Fiber",
        description: "Add more vegetables, fruits, or whole grains to reach your fiber goal of 25g daily.",
        priority: "medium",
        actionable: true
      });
    }

    // Achievement notifications
    if (totals.protein >= dailyGoals.protein && totals.calories <= dailyGoals.calories * 1.1) {
      recommendations.push({
        type: "achievement",
        title: "Great Job on Protein!",
        description: "You've hit your protein target while maintaining balanced calories!",
        priority: "low",
        actionable: false
      });
    }

    setAiRecommendations(recommendations);
  };

  // Calculate weekly trends
  const calculateWeeklyTrends = () => {
    const trends: WeeklyTrend[] = [];
    const today = new Date();
    
    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      date.setHours(0, 0, 0, 0);
      
      const dayMeals = meals.filter(meal => 
        meal.timestamp >= date && meal.timestamp < new Date(date.getTime() + 24 * 60 * 60 * 1000)
      );
      
      const dayWater = waterIntake.filter(intake => 
        intake.timestamp >= date && intake.timestamp < new Date(date.getTime() + 24 * 60 * 60 * 1000)
      );

      const totals = dayMeals.reduce(
        (acc, meal) => ({
          calories: acc.calories + meal.totalCalories,
          protein: acc.protein + meal.totalProtein,
          carbs: acc.carbs + meal.totalCarbs,
          fat: acc.fat + meal.totalFat,
          fiber: acc.fiber + meal.foods.reduce((sum, food) => sum + (food.fiber || 0), 0)
        }),
        { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 }
      );

      const waterTotal = dayWater.reduce((sum, intake) => sum + intake.amount, 0);
      const nutritionScore = getNutritionScore({ ...totals, water: waterTotal });

      trends.push({
        week: date.toLocaleDateString('en-US', { weekday: 'short' }),
        avgCalories: totals.calories,
        avgProtein: totals.protein,
        avgCarbs: totals.carbs,
        avgFat: totals.fat,
        avgWater: waterTotal,
        nutritionScore
      });
    }
    
    setWeeklyTrends(trends);
  };

  // Filter food database based on search
  const getFilteredFoodDatabase = () => {
    if (!foodSearchQuery) return foodDatabase;
    
    return foodDatabase.filter(food => 
      food.name.toLowerCase().includes(foodSearchQuery.toLowerCase()) ||
      food.vitamins?.some(vit => vit.toLowerCase().includes(foodSearchQuery.toLowerCase())) ||
      food.minerals?.some(min => min.toLowerCase().includes(foodSearchQuery.toLowerCase()))
    );
  };

  // Filter recipes based on search and dietary preferences
  const getFilteredRecipes = () => {
    let filtered = sampleRecipes;
    
    if (recipeSearchQuery) {
      filtered = filtered.filter(recipe =>
        recipe.name.toLowerCase().includes(recipeSearchQuery.toLowerCase()) ||
        recipe.tags.some(tag => tag.toLowerCase().includes(recipeSearchQuery.toLowerCase()))
      );
    }

    // Filter by dietary restrictions
    if (dietaryProfile.restrictions.length > 0) {
      filtered = filtered.filter(recipe => {
        const hasRestrictedIngredients = recipe.ingredients.some(ingredient =>
          ingredient.allergens?.some(allergen =>
            dietaryProfile.restrictions.includes(allergen.toLowerCase())
          )
        );
        return !hasRestrictedIngredients;
      });
    }

    return filtered;
  };

  // Smart meal suggestions based on goals
  const getSmartMealSuggestions = () => {
    const totals = calculateTodayTotals();
    const remainingCalories = dailyGoals.calories - totals.calories;
    const remainingProtein = dailyGoals.protein - totals.protein;
    
    if (remainingCalories <= 0) return [];

    return sampleRecipes.filter(recipe => {
      const recipeCalories = recipe.ingredients.reduce((sum, food) => sum + food.calories, 0);
      const recipeProtein = recipe.ingredients.reduce((sum, food) => sum + food.protein, 0);
      
      return recipeCalories <= remainingCalories && 
             (remainingProtein > 0 ? recipeProtein > 10 : true);
    });
  };

  // Hydration reminder system
  useEffect(() => {
    if (!hydrationReminders) return;

    const interval = setInterval(() => {
      const totals = calculateTodayTotals();
      const hoursPassed = new Date().getHours();
      
      // Remind every 2 hours during daytime
      if (hoursPassed >= 8 && hoursPassed <= 20 && hoursPassed % 2 === 0) {
        if (totals.water < dailyGoals.water * 0.8) {
          // In a real app, this would send a notification
          console.log("Time to hydrate! You're behind on your water goal.");
        }
      }
    }, 60 * 60 * 1000); // Check every hour

    return () => clearInterval(interval);
  }, [hydrationReminders, dailyGoals.water]);

  // Update goals based on profile changes
  useEffect(() => {
    const bmr = calculateBMR();
    let calorieGoal = bmr;

    // Adjust based on goals
    switch (dietaryProfile.goals) {
      case "weight_loss":
        calorieGoal = Math.round(bmr * 0.85); // 15% deficit
        break;
      case "muscle_gain":
        calorieGoal = Math.round(bmr * 1.1); // 10% surplus
        break;
      case "athletic":
        calorieGoal = Math.round(bmr * 1.15); // 15% surplus
        break;
      default:
        calorieGoal = bmr;
    }

    setDailyGoals(prev => ({
      ...prev,
      calories: calorieGoal,
      protein: Math.round(dietaryProfile.weight * 1.6), // 1.6g per kg
      carbs: Math.round(calorieGoal * 0.5 / 4), // 50% of calories
      fat: Math.round(calorieGoal * 0.25 / 9), // 25% of calories
      water: Math.round(dietaryProfile.weight * 35) // 35ml per kg
    }));
  }, [dietaryProfile]);

  // Handler functions
  const handleAddMeal = () => {
    const validFoods = newMeal.foods.filter(food => food.name && food.calories);
    if (validFoods.length === 0) return;

    const processedFoods: Food[] = validFoods.map(food => ({
      id: Date.now().toString() + Math.random(),
      name: food.name,
      calories: parseFloat(food.calories) || 0,
      protein: parseFloat(food.protein) || 0,
      carbs: parseFloat(food.carbs) || 0,
      fat: parseFloat(food.fat) || 0,
      fiber: parseFloat(food.fiber) || 0,
      sugar: parseFloat(food.sugar) || 0,
      category: newMeal.type
    }));

    const totals = processedFoods.reduce(
      (acc, food) => ({
        calories: acc.calories + food.calories,
        protein: acc.protein + food.protein,
        carbs: acc.carbs + food.carbs,
        fat: acc.fat + food.fat
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 }
    );

    const meal: Meal = {
      id: Date.now().toString(),
      foods: processedFoods,
      timestamp: new Date(),
      type: newMeal.type,
      totalCalories: totals.calories,
      totalProtein: totals.protein,
      totalCarbs: totals.carbs,
      totalFat: totals.fat,
      mood: newMeal.mood,
      energy: newMeal.energy
    };

    setMeals(prev => [...prev, meal]);
    setNewMeal({
      foods: [{ name: "", calories: "", protein: "", carbs: "", fat: "", fiber: "", sugar: "" }],
      type: "breakfast",
      mood: "neutral",
      energy: "medium"
    });
    setShowMealForm(false);
    generateAIRecommendations();
  };

  const handleQuickAddMeal = () => {
    // Quick add with common meal templates
    const quickMeals = {
      breakfast: [
        { name: "Oatmeal", calories: "150", protein: "5", carbs: "27", fat: "3", fiber: "4", sugar: "1" },
        { name: "Banana", calories: "105", protein: "1", carbs: "27", fat: "0", fiber: "3", sugar: "14" }
      ],
      lunch: [
        { name: "Grilled Chicken", calories: "165", protein: "31", carbs: "0", fat: "3.6", fiber: "0", sugar: "0" },
        { name: "Brown Rice", calories: "216", protein: "5", carbs: "45", fat: "2", fiber: "4", sugar: "1" }
      ],
      dinner: [
        { name: "Salmon", calories: "208", protein: "20", carbs: "0", fat: "13", fiber: "0", sugar: "0" },
        { name: "Sweet Potato", calories: "103", protein: "2", carbs: "24", fat: "0.1", fiber: "4", sugar: "4" }
      ],
      snack: [
        { name: "Greek Yogurt", calories: "100", protein: "17", carbs: "6", fat: "0.7", fiber: "0", sugar: "6" }
      ]
    };

    const template = quickMeals[newMeal.type as keyof typeof quickMeals];
    if (template) {
      setNewMeal(prev => ({
        ...prev,
        foods: template
      }));
    }
  };

  const handleAddWater = () => {
    const intake: WaterIntake = {
      id: Date.now().toString(),
      amount: parseInt(waterAmount) || 250,
      timestamp: new Date(),
      type: waterType
    };
    setWaterIntake(prev => [...prev, intake]);
    setWaterAmount("250");
    setWaterType("glass");
    setShowWaterForm(false);
    generateAIRecommendations();
  };

  const selectFoodFromDatabase = (index: number, foodName: string) => {
    const food = foodDatabase.find(f => f.name === foodName);
    if (food) {
      const updatedFoods = [...newMeal.foods];
      updatedFoods[index] = {
        ...updatedFoods[index],
        name: food.name,
        calories: food.calories.toString(),
        protein: food.protein.toString(),
        carbs: food.carbs.toString(),
        fat: food.fat.toString(),
        fiber: food.fiber.toString(),
        sugar: food.sugar.toString()
      };
      setNewMeal(prev => ({ ...prev, foods: updatedFoods }));
    }
  };

  const updateFoodField = (index: number, field: string, value: string) => {
    const updatedFoods = [...newMeal.foods];
    updatedFoods[index] = {
      ...updatedFoods[index],
      [field]: value
    };
    setNewMeal(prev => ({ ...prev, foods: updatedFoods }));
  };

  const addFoodToMeal = () => {
    setNewMeal(prev => ({
      ...prev,
      foods: [...prev.foods, { name: "", calories: "", protein: "", carbs: "", fat: "", fiber: "", sugar: "" }]
    }));
  };

  const removeFoodFromMeal = (index: number) => {
    if (newMeal.foods.length > 1) {
      setNewMeal(prev => ({
        ...prev,
        foods: prev.foods.filter((_, i) => i !== index)
      }));
    }
  };

  const handleViewRecipe = (recipe: Recipe) => {
    // In a real app, this would open a detailed recipe view
    alert(`Recipe: ${recipe.name}\n\nPrep: ${recipe.prepTime}min\nCook: ${recipe.cookTime}min\nServings: ${recipe.servings}\n\nIngredients:\n${recipe.ingredients.map(ing => `• ${ing.name}`).join('\n')}\n\nInstructions:\n${recipe.instructions.map((inst, i) => `${i + 1}. ${inst}`).join('\n')}`);
  };

  const handleAddFoodFromSearch = (food: typeof foodDatabase[0]) => {
    const newFood: Food = {
      id: Date.now().toString(),
      name: food.name,
      calories: food.calories,
      protein: food.protein,
      carbs: food.carbs,
      fat: food.fat,
      fiber: food.fiber,
      sugar: food.sugar,
      category: newMeal.type,
      glycemicIndex: food.glycemicIndex,
      vitamins: food.vitamins,
      minerals: food.minerals,
      allergens: food.allergens,
      servingSize: food.servingSize
    };

    // Create a quick meal with just this food
    const meal: Meal = {
      id: Date.now().toString(),
      foods: [newFood],
      timestamp: new Date(),
      type: newMeal.type,
      totalCalories: food.calories,
      totalProtein: food.protein,
      totalCarbs: food.carbs,
      totalFat: food.fat,
      mood: newMeal.mood,
      energy: newMeal.energy
    };

    setMeals(prev => [...prev, meal]);
    generateAIRecommendations();
  };

  const handleDeleteMeal = (mealId: string) => {
    setMeals(prev => prev.filter(meal => meal.id !== mealId));
    generateAIRecommendations();
  };

  const handleDeleteWater = (waterId: string) => {
    setWaterIntake(prev => prev.filter(intake => intake.id !== waterId));
    generateAIRecommendations();
  };

  const calculateTodayTotals = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const todayMeals = meals.filter(meal => meal.timestamp >= today);
    const totals = todayMeals.reduce(
      (acc, meal) => ({
        calories: acc.calories + meal.totalCalories,
        protein: acc.protein + meal.totalProtein,
        carbs: acc.carbs + meal.totalCarbs,
        fat: acc.fat + meal.totalFat,
        fiber: acc.fiber + meal.foods.reduce((sum, food) => sum + (food.fiber || 0), 0)
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 }
    );

    const todayWater = waterIntake
      .filter(intake => intake.timestamp >= today)
      .reduce((sum, intake) => sum + intake.amount, 0);

    return { ...totals, water: todayWater };
  };

  const getNutritionScore = (totals: ReturnType<typeof calculateTodayTotals>) => {
    const calorieScore = Math.min(100, (totals.calories / dailyGoals.calories) * 100);
    const proteinScore = Math.min(100, (totals.protein / dailyGoals.protein) * 100);
    const carbsScore = Math.min(100, (totals.carbs / dailyGoals.carbs) * 100);
    const fatScore = Math.min(100, (totals.fat / dailyGoals.fat) * 100);
    const waterScore = Math.min(100, (totals.water / dailyGoals.water) * 100);
    
    return Math.round((calorieScore + proteinScore + carbsScore + fatScore + waterScore) / 5);
  };

  const getGradeColor = (grade: string) => {
    switch (grade) {
      case "A": return "text-green-500";
      case "B": return "text-blue-500";
      case "C": return "text-yellow-500";
      case "D": return "text-orange-500";
      case "F": return "text-red-500";
      default: return "text-gray-500";
    }
  };

  const getGrade = (score: number) => {
    if (score >= 90) return "A";
    if (score >= 80) return "B";
    if (score >= 70) return "C";
    if (score >= 60) return "D";
    return "F";
  };

  const totals = calculateTodayTotals();
  const nutritionScore = getNutritionScore(totals);
  const grade = getGrade(nutritionScore);

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Advanced Nutrition Tracker</h1>
        <Button onClick={() => setShowProfileForm(true)}>
          <Settings className="mr-2 h-4 w-4" />
          Profile Settings
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="meals">Meals</TabsTrigger>
          <TabsTrigger value="recipes">Recipes</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
          <TabsTrigger value="insights">AI Insights</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          {/* Daily Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <Flame className="h-4 w-4 text-orange-500" />
                  Calories
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{totals.calories}</div>
                <Progress value={(totals.calories / dailyGoals.calories) * 100} className="mt-2" />
                <div className="text-xs text-gray-500 mt-1">Goal: {dailyGoals.calories}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <Dumbbell className="h-4 w-4 text-blue-500" />
                  Protein
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{totals.protein.toFixed(1)}g</div>
                <Progress value={(totals.protein / dailyGoals.protein) * 100} className="mt-2" />
                <div className="text-xs text-gray-500 mt-1">Goal: {dailyGoals.protein}g</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <Droplets className="h-4 w-4 text-cyan-500" />
                  Hydration
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{totals.water}ml</div>
                <Progress value={(totals.water / dailyGoals.water) * 100} className="mt-2" />
                <div className="text-xs text-gray-500 mt-1">Goal: {dailyGoals.water}ml</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <Award className="h-4 w-4 text-purple-500" />
                  Score
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className={`text-2xl font-bold ${getGradeColor(grade)}`}>{grade}</div>
                <Progress value={nutritionScore} className="mt-2" />
                <div className="text-xs text-gray-500 mt-1">{nutritionScore}/100</div>
              </CardContent>
            </Card>
          </div>

          {/* AI Recommendations */}
          {aiRecommendations.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Brain className="h-5 w-5" />
                  AI Recommendations
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {aiRecommendations.map((insight, index) => (
                  <div key={index} className={`p-3 rounded-lg border ${
                    insight.type === 'warning' ? 'border-red-200 bg-red-50' :
                    insight.type === 'recommendation' ? 'border-blue-200 bg-blue-50' :
                    insight.type === 'achievement' ? 'border-green-200 bg-green-50' :
                    'border-gray-200 bg-gray-50'
                  }`}>
                    <div className="flex items-start gap-2">
                      {insight.type === 'warning' && <AlertCircle className="w-5 h-5 text-red-500 mt-0.5" />}
                      {insight.type === 'recommendation' && <Lightbulb className="w-5 h-5 text-blue-500 mt-0.5" />}
                      {insight.type === 'achievement' && <Award className="w-5 h-5 text-green-500 mt-0.5" />}
                      {insight.type === 'tip' && <Target className="w-5 h-5 text-gray-500 mt-0.5" />}
                      <div>
                        <div className="font-medium">{insight.title}</div>
                        <div className="text-sm text-gray-600">{insight.description}</div>
                      </div>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Smart Meal Suggestions */}
          {getSmartMealSuggestions().length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ChefHat className="h-5 w-5" />
                  Smart Meal Suggestions
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {getSmartMealSuggestions().map(recipe => (
                    <div key={recipe.id} className="p-4 border rounded-lg">
                      <h4 className="font-semibold">{recipe.name}</h4>
                      <div className="text-sm text-gray-600 mt-1">
                        {recipe.prepTime + recipe.cookTime} min • {recipe.difficulty}
                      </div>
                      <div className="flex flex-wrap gap-1 mt-2">
                        {recipe.tags.map((tag, i) => (
                          <Badge key={i} variant="secondary" className="text-xs">{tag}</Badge>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="meals" className="space-y-6">
          {/* Meal Logging Form */}
          <Card>
            <CardHeader>
              <CardTitle>Log New Meal</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label>Meal Type</Label>
                  <Select value={newMeal.type} onValueChange={(value: any) => setNewMeal(prev => ({ ...prev, type: value }))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="breakfast">Breakfast</SelectItem>
                      <SelectItem value="lunch">Lunch</SelectItem>
                      <SelectItem value="dinner">Dinner</SelectItem>
                      <SelectItem value="snack">Snack</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>How are you feeling?</Label>
                  <Select value={newMeal.mood} onValueChange={(value: any) => setNewMeal(prev => ({ ...prev, mood: value }))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="great">Great</SelectItem>
                      <SelectItem value="good">Good</SelectItem>
                      <SelectItem value="neutral">Neutral</SelectItem>
                      <SelectItem value="poor">Poor</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="mt-4">
                <Label>Search Foods</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search for foods..."
                    value={foodSearchQuery}
                    onChange={(e) => setFoodSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              <div className="mt-4">
                <Label>Available Foods</Label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mt-2 max-h-40 overflow-y-auto">
                  {getFilteredFoodDatabase().map((food, index) => (
                    <div 
                      key={index} 
                      className="p-2 border rounded text-sm hover:bg-gray-50 cursor-pointer"
                      onClick={() => handleAddFoodFromSearch(food)}
                    >
                      <div className="font-medium">{food.name}</div>
                      <div className="text-xs text-gray-500">
                        {food.calories} cal • P:{food.protein}g C:{food.carbs}g F:{food.fat}g
                        {food.servingSize && ` • ${food.servingSize}`}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex gap-2 mt-4">
                <Button onClick={handleAddMeal}>Log Meal</Button>
                <Button variant="outline" onClick={handleQuickAddMeal}>Quick Add</Button>
              </div>
            </CardContent>
          </Card>

          {/* Today's Meals */}
          <Card>
            <CardHeader>
              <CardTitle>Today's Meals</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {meals.length === 0 ? (
                  <div className="text-center text-gray-500 py-8">
                    No meals logged today. Start tracking your nutrition!
                  </div>
                ) : (
                  meals.map(meal => (
                    <div key={meal.id} className="p-4 border rounded-lg">
                      <div className="flex justify-between items-start">
                        <div>
                          <div className="font-semibold capitalize">{meal.type}</div>
                          <div className="text-sm text-gray-600">
                            {meal.foods.map(food => food.name).join(", ")}
                          </div>
                          <div className="text-xs text-gray-500">
                            {meal.timestamp.toLocaleTimeString()} • {meal.totalCalories} calories
                          </div>
                          {meal.mood && (
                            <div className="text-xs text-gray-500 mt-1">
                              Feeling: {meal.mood}
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="text-sm font-medium">
                            P: {meal.totalProtein.toFixed(1)}g | C: {meal.totalCarbs.toFixed(1)}g | F: {meal.totalFat.toFixed(1)}g
                          </div>
                          <Button 
                            size="sm" 
                            variant="outline" 
                            onClick={() => handleDeleteMeal(meal.id)}
                            className="text-red-500 hover:text-red-700"
                          >
                            Delete
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>

          {/* Water Intake */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Droplets className="h-5 w-5" />
                Hydration Tracker
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex gap-2">
                <Input
                  placeholder="Amount (ml)"
                  value={waterAmount}
                  onChange={(e) => setWaterAmount(e.target.value)}
                />
                <Select value={waterType} onValueChange={(value: any) => setWaterType(value)}>
                  <SelectTrigger className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="glass">Glass</SelectItem>
                    <SelectItem value="bottle">Bottle</SelectItem>
                    <SelectItem value="meal">With Meal</SelectItem>
                    <SelectItem value="workout">Workout</SelectItem>
                  </SelectContent>
                </Select>
                <Button onClick={handleAddWater}>Add Water</Button>
              </div>
              
              <div className="space-y-2">
                {waterIntake.map(intake => (
                  <div key={intake.id} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                    <span>{intake.amount}ml - {intake.type || 'glass'}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-500">
                        {intake.timestamp.toLocaleTimeString()}
                      </span>
                      <Button 
                        size="sm" 
                        variant="outline" 
                        onClick={() => handleDeleteWater(intake.id)}
                        className="text-red-500 hover:text-red-700"
                      >
                        Delete
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="recipes" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Recipe Collection</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="relative mb-4">
                <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search recipes..."
                  value={recipeSearchQuery}
                  onChange={(e) => setRecipeSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {getFilteredRecipes().map(recipe => (
                  <Card key={recipe.id}>
                    <CardHeader>
                      <CardTitle className="text-lg">{recipe.name}</CardTitle>
                      <div className="flex gap-2">
                        <Badge variant="secondary">{recipe.cuisine}</Badge>
                        <Badge variant="outline">{recipe.difficulty}</Badge>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        <div className="flex justify-between text-sm">
                          <span>Prep: {recipe.prepTime}min</span>
                          <span>Cook: {recipe.cookTime}min</span>
                          <span>Servings: {recipe.servings}</span>
                        </div>
                        
                        <div>
                          <div className="font-medium text-sm mb-1">Ingredients:</div>
                          <div className="text-xs text-gray-600">
                            {recipe.ingredients.map(ing => ing.name).join(", ")}
                          </div>
                        </div>

                        <div>
                          <div className="font-medium text-sm mb-1">Nutrition per serving:</div>
                          <div className="text-xs text-gray-600">
                            {recipe.ingredients.reduce((sum, food) => sum + food.calories, 0)} cal • 
                            P: {recipe.ingredients.reduce((sum, food) => sum + food.protein, 0).toFixed(1)}g
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-1">
                          {recipe.tags.map((tag, i) => (
                            <Badge key={i} variant="outline" className="text-xs">{tag}</Badge>
                          ))}
                        </div>

                        <Button className="w-full" size="sm" onClick={() => handleViewRecipe(recipe)}>
                          View Recipe
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5" />
                Weekly Trends
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {weeklyTrends.map((trend, index) => (
                  <div key={index} className="flex items-center justify-between p-3 border rounded">
                    <div className="font-medium">{trend.week}</div>
                    <div className="flex gap-4 text-sm">
                      <span>{trend.avgCalories} cal</span>
                      <span>P: {trend.avgProtein.toFixed(1)}g</span>
                      <span>W: {trend.avgWater}ml</span>
                      <span className="font-semibold">{trend.nutritionScore}/100</span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="insights" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Brain className="h-5 w-5" />
                Personalized Insights
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="p-4 bg-blue-50 rounded-lg">
                  <h4 className="font-semibold mb-2">Your Nutrition Profile</h4>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>Goal: {dietaryProfile.goals}</div>
                    <div>Activity: {dietaryProfile.activityLevel}</div>
                    <div>BMR: {calculateBMR()} cal/day</div>
                    <div>Target: {dailyGoals.calories} cal/day</div>
                  </div>
                </div>

                <div className="p-4 bg-green-50 rounded-lg">
                  <h4 className="font-semibold mb-2">Achievements</h4>
                  <div className="space-y-2 text-sm">
                    {totals.protein >= dailyGoals.protein && (
                      <div className="flex items-center gap-2">
                        <Award className="h-4 w-4 text-green-500" />
                        <span>Protein goal achieved!</span>
                      </div>
                    )}
                    {totals.water >= dailyGoals.water && (
                      <div className="flex items-center gap-2">
                        <Droplets className="h-4 w-4 text-cyan-500" />
                        <span>Hydration goal achieved!</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="p-4 bg-yellow-50 rounded-lg">
                  <h4 className="font-semibold mb-2">Areas for Improvement</h4>
                  <div className="space-y-2 text-sm">
                    {totals.fiber < dailyGoals.fiber && (
                      <div>• Increase fiber intake with more vegetables and whole grains</div>
                    )}
                    {totals.water < dailyGoals.water * 0.8 && (
                      <div>• Drink more water throughout the day</div>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Profile Settings Modal */}
      {showProfileForm && (
        <Card className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <CardContent className="bg-white p-6 rounded-lg max-w-2xl w-full max-h-[80vh] overflow-y-auto">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Profile Settings</span>
                <Button variant="outline" size="sm" onClick={() => setShowProfileForm(false)}>
                  Close
                </Button>
              </CardTitle>
            </CardHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label>Age</Label>
                  <Input
                    type="number"
                    value={dietaryProfile.age}
                    onChange={(e) => setDietaryProfile(prev => ({ ...prev, age: parseInt(e.target.value) || 30 }))}
                  />
                </div>
                <div>
                  <Label>Gender</Label>
                  <Select value={dietaryProfile.gender} onValueChange={(value: any) => setDietaryProfile(prev => ({ ...prev, gender: value }))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="male">Male</SelectItem>
                      <SelectItem value="female">Female</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Height (cm)</Label>
                  <Input
                    type="number"
                    value={dietaryProfile.height}
                    onChange={(e) => setDietaryProfile(prev => ({ ...prev, height: parseInt(e.target.value) || 175 }))}
                  />
                </div>
                <div>
                  <Label>Weight (kg)</Label>
                  <Input
                    type="number"
                    value={dietaryProfile.weight}
                    onChange={(e) => setDietaryProfile(prev => ({ ...prev, weight: parseInt(e.target.value) || 70 }))}
                  />
                </div>
                <div>
                  <Label>Activity Level</Label>
                  <Select value={dietaryProfile.activityLevel} onValueChange={(value: any) => setDietaryProfile(prev => ({ ...prev, activityLevel: value }))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="sedentary">Sedentary</SelectItem>
                      <SelectItem value="light">Light Activity</SelectItem>
                      <SelectItem value="moderate">Moderate Activity</SelectItem>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="very_active">Very Active</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Goals</Label>
                  <Select value={dietaryProfile.goals} onValueChange={(value: any) => setDietaryProfile(prev => ({ ...prev, goals: value }))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="weight_loss">Weight Loss</SelectItem>
                      <SelectItem value="muscle_gain">Muscle Gain</SelectItem>
                      <SelectItem value="maintenance">Maintenance</SelectItem>
                      <SelectItem value="athletic">Athletic Performance</SelectItem>
                      <SelectItem value="health">General Health</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label>Dietary Preferences</Label>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  {['Vegetarian', 'Vegan', 'Gluten-Free', 'Dairy-Free', 'Low-Carb', 'Keto', 'Paleo', 'Mediterranean'].map(pref => (
                    <div key={pref} className="flex items-center space-x-2">
                      <Checkbox
                        id={pref}
                        checked={dietaryProfile.preferences.includes(pref)}
                        onCheckedChange={(checked) => {
                          if (checked) {
                            setDietaryProfile(prev => ({ ...prev, preferences: [...prev.preferences, pref] }));
                          } else {
                            setDietaryProfile(prev => ({ ...prev, preferences: prev.preferences.filter(p => p !== pref) }));
                          }
                        }}
                      />
                      <Label htmlFor={pref} className="text-sm">{pref}</Label>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <Label>Allergies</Label>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  {['Nuts', 'Dairy', 'Gluten', 'Soy', 'Eggs', 'Fish', 'Shellfish', 'Peanuts'].map(allergy => (
                    <div key={allergy} className="flex items-center space-x-2">
                      <Checkbox
                        id={allergy}
                        checked={dietaryProfile.allergies.includes(allergy)}
                        onCheckedChange={(checked) => {
                          if (checked) {
                            setDietaryProfile(prev => ({ ...prev, allergies: [...prev.allergies, allergy] }));
                          } else {
                            setDietaryProfile(prev => ({ ...prev, allergies: prev.allergies.filter(a => a !== allergy) }));
                          }
                        }}
                      />
                      <Label htmlFor={allergy} className="text-sm">{allergy}</Label>
                    </div>
                  ))}
                </div>
              </div>

              <Button onClick={() => setShowProfileForm(false)} className="w-full">
                Save Profile
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
