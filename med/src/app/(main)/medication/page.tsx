"use client";

import { useState, useEffect } from "react";
import { Pill, Plus, Clock, Check, AlertCircle, Calendar, Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";

interface Medication {
  id: string;
  name: string;
  dosage: string;
  frequency: string;
  time: string[];
  status: "completed" | "pending" | "upcoming" | "missed";
  nextDose?: Date;
  adherenceCount: number;
  totalDoses: number;
  instructions?: string;
  refills?: number;
  remindersEnabled: boolean;
  reminderAdvance: number; // minutes before dose to remind
  startDate: Date;
  endDate?: Date; // When the medication course ends
  durationDays?: number; // Duration in days
}

export default function MedicationPage() {
  const [medications, setMedications] = useState<Medication[]>([]);

  const [showAddForm, setShowAddForm] = useState(false);
  const [showReminderForm, setShowReminderForm] = useState(false);
  const [selectedMed, setSelectedMed] = useState<string>("");
  const [showRefillForm, setShowRefillForm] = useState(false);
  const [refillRequests, setRefillRequests] = useState<{
    medicationId: string;
    medicationName: string;
    dosage: string;
    requestedDate: Date;
    status: 'pending' | 'approved' | 'rejected';
    notes?: string;
  }[]>([]);
  const [reminderSettings, setReminderSettings] = useState({
    enabled: false,
    advance: 15, // 15 minutes before
    sound: true,
    persistent: true
  });
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>("default");
  const [newMedication, setNewMedication] = useState({
    name: "",
    dosage: "",
    frequency: "",
    time: [""],
    instructions: "",
    durationDays: "",
    startDate: new Date().toISOString().split('T')[0] // Today's date in YYYY-MM-DD format
  });

  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
      updateMedicationStatus();
      checkMedicationReminders();
      checkExpiredMedications();
    }, 60000); // Update every minute

    return () => clearInterval(timer);
  }, [medications, reminderSettings, notificationPermission]);

  // Load medications from localStorage on component mount
  useEffect(() => {
    const savedMedications = localStorage.getItem('medications');
    if (savedMedications) {
      try {
        const parsedMedications = JSON.parse(savedMedications);
        // Convert string dates back to Date objects and set default values
        const medicationsWithDates = parsedMedications.map((med: any) => ({
          ...med,
          nextDose: med.nextDose ? new Date(med.nextDose) : undefined,
          remindersEnabled: med.remindersEnabled || false,
          reminderAdvance: med.reminderAdvance || 15,
          startDate: med.startDate ? new Date(med.startDate) : new Date(),
          endDate: med.endDate ? new Date(med.endDate) : undefined,
          durationDays: med.durationDays
        }));
        setMedications(medicationsWithDates);
      } catch (error) {
        console.error('Error loading medications from localStorage:', error);
      }
    }
  }, []);

  // Save medications to localStorage whenever they change
  useEffect(() => {
    if (medications.length > 0) {
      localStorage.setItem('medications', JSON.stringify(medications));
    } else {
      localStorage.removeItem('medications');
    }
  }, [medications]);

  // Save refill requests to localStorage
  useEffect(() => {
    if (refillRequests.length > 0) {
      localStorage.setItem('refillRequests', JSON.stringify(refillRequests));
    } else {
      localStorage.removeItem('refillRequests');
    }
  }, [refillRequests]);

  // Load refill requests from localStorage
  useEffect(() => {
    const savedRefillRequests = localStorage.getItem('refillRequests');
    if (savedRefillRequests) {
      try {
        const parsedRequests = JSON.parse(savedRefillRequests);
        // Convert string dates back to Date objects
        const requestsWithDates = parsedRequests.map((req: any) => ({
          ...req,
          requestedDate: new Date(req.requestedDate)
        }));
        setRefillRequests(requestsWithDates);
      } catch (error) {
        console.error('Error loading refill requests from localStorage:', error);
      }
    }
  }, []);

  // Check notification permission on mount
  useEffect(() => {
    if ('Notification' in window) {
      setNotificationPermission(Notification.permission);
    }
  }, []);

  // Request notification permission
  const requestNotificationPermission = async () => {
    if ('Notification' in window) {
      const permission = await Notification.requestPermission();
      setNotificationPermission(permission);
      return permission === 'granted';
    }
    return false;
  };

  // Send medication reminder notification
  const sendReminderNotification = (medication: Medication) => {
    if (notificationPermission !== 'granted') return;

    // Play custom sound first (more reliable than notification sound)
    if (reminderSettings.sound) {
      playReminderSound();
    }

    const notification = new Notification(`Medication Reminder: ${medication.name}`, {
      body: `Time to take ${medication.dosage} of ${medication.name}${medication.instructions ? ` - ${medication.instructions}` : ''}`,
      icon: '/pill-icon.png',
      badge: '/pill-badge.png',
      tag: medication.id,
      requireInteraction: reminderSettings.persistent,
      silent: true // We'll handle sound ourselves
    });

    // Auto-close after 10 seconds if not persistent
    if (!reminderSettings.persistent) {
      setTimeout(() => notification.close(), 10000);
    }
  };

  // Play reminder sound using Web Audio API or Audio element
  const playReminderSound = () => {
    try {
      // Method 1: Try Web Audio API for custom beep
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      oscillator.frequency.value = 800; // 800 Hz tone
      oscillator.type = 'sine';
      
      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
      
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.5);

      // Play multiple beeps for medication reminder
      setTimeout(() => {
        const osc2 = audioContext.createOscillator();
        const gain2 = audioContext.createGain();
        osc2.connect(gain2);
        gain2.connect(audioContext.destination);
        osc2.frequency.value = 800;
        osc2.type = 'sine';
        gain2.gain.setValueAtTime(0.3, audioContext.currentTime);
        gain2.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
        osc2.start(audioContext.currentTime);
        osc2.stop(audioContext.currentTime + 0.5);
      }, 600);

    } catch (error) {
      // Fallback: Try HTML5 Audio with data URI
      try {
        const audio = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBSuBzvLZiTYIG2m98OScTgwOUarm7blmGgU7k9n1unEiBC13yO/eizEIHWq+8+OWT');
        audio.volume = 0.5;
        audio.play().catch(e => console.log('Audio play failed:', e));
      } catch (audioError) {
        console.log('Both audio methods failed, using vibration as fallback');
        // Final fallback: Vibration if available
        if ('vibrate' in navigator) {
          navigator.vibrate([200, 100, 200]);
        }
      }
    }
  };

  // Test sound function for user to check if sound works
  const testReminderSound = () => {
    if (reminderSettings.sound) {
      playReminderSound();
      setTimeout(() => {
        const message = `Test sound played! 

If you didn't hear anything, please check:
1. Device volume is turned up
2. Browser is not muted
3. Browser allows audio playback (try clicking anywhere first)
4. No headphones are connected (or check headphones)

Note: Some browsers require user interaction before playing sounds.`;
        alert(message);
      }, 1000);
    } else {
      alert('Enable sound in reminder settings to test audio.');
    }
  };

  // Handle refill request
  const handleRefillRequest = (medicationId: string) => {
    const medication = medications.find(med => med.id === medicationId);
    if (!medication) return;

    // Check if there's already a pending request for this medication
    const existingRequest = refillRequests.find(
      req => req.medicationId === medicationId && req.status === 'pending'
    );

    if (existingRequest) {
      alert('You already have a pending refill request for this medication.');
      return;
    }

    const newRequest = {
      medicationId: medication.id,
      medicationName: medication.name,
      dosage: medication.dosage,
      requestedDate: new Date(),
      status: 'pending' as const,
      notes: ''
    };

    setRefillRequests(prev => [...prev, newRequest]);

    // Send notification if enabled
    if (notificationPermission === 'granted') {
      new Notification(`Refill Requested: ${medication.name}`, {
        body: `Your refill request for ${medication.name} (${medication.dosage}) has been submitted.`,
        icon: '/pill-icon.png',
        tag: `refill-${medication.id}`,
        requireInteraction: false
      });
    }

    alert(`Refill request submitted for ${medication.name}! You'll be notified when it's approved.`);
    setShowRefillForm(false);
  };

  // Approve refill request (for demo purposes - in real app this would be done by doctor/pharmacy)
  const handleApproveRefill = (requestId: string) => {
    setRefillRequests(prev => prev.map(req => {
      if (req.medicationId === requestId) {
        return { ...req, status: 'approved' as const };
      }
      return req;
    }));

    // Update medication refills
    const request = refillRequests.find(req => req.medicationId === requestId);
    if (request) {
      setMedications(prev => prev.map(med => {
        if (med.id === request.medicationId && med.refills !== undefined) {
          return { ...med, refills: med.refills + 1 };
        }
        return med;
      }));
    }

    alert('Refill request approved! Medication refills updated.');
  };

  // Get pending refill requests count
  const getPendingRefillCount = () => {
    return refillRequests.filter(req => req.status === 'pending').length;
  };

  // Check for due medications and send notifications
  const checkMedicationReminders = () => {
    if (!reminderSettings.enabled || notificationPermission !== 'granted') return;

    const now = new Date();
    const currentHour = now.getHours();
    const currentMinute = now.getMinutes();
    const currentTimeInMinutes = currentHour * 60 + currentMinute;

    medications.forEach(med => {
      if (!med.remindersEnabled) return;

      med.time.forEach(time => {
        const [hour, minute] = time.split(':').map(Number);
        const doseTimeInMinutes = hour * 60 + minute;
        const reminderTimeInMinutes = doseTimeInMinutes - reminderSettings.advance;

        // Check if it's reminder time (within 1 minute window)
        if (Math.abs(currentTimeInMinutes - reminderTimeInMinutes) <= 1) {
          sendReminderNotification(med);
        }
      });
    });
  };

  // Check and remove expired medications
  const checkExpiredMedications = () => {
    const now = new Date();
    
    setMedications(prev => {
      const activeMeds = prev.filter(med => {
        // If medication has an end date and it's passed, remove it
        if (med.endDate && now > med.endDate) {
          // Send completion notification
          if (notificationPermission === 'granted') {
            new Notification(`Medication Course Completed: ${med.name}`, {
              body: `Your ${med.durationDays}-day course of ${med.name} (${med.dosage}) has been completed. Please consult your doctor if you need a refill.`,
              icon: '/pill-icon.png',
              tag: `completed-${med.id}`,
              requireInteraction: false
            });
          }
          return false; // Remove this medication
        }
        return true; // Keep this medication
      });

      // If medications were removed, show a notification
      if (activeMeds.length < prev.length) {
        const removedCount = prev.length - activeMeds.length;
        console.log(`Removed ${removedCount} expired medication(s)`);
      }

      return activeMeds;
    });
  };

  const updateMedicationStatus = () => {
    const now = new Date();
    const currentHour = now.getHours();
    const currentMinute = now.getMinutes();

    setMedications(prev => prev.map(med => {
      const currentTimeStr = `${currentHour.toString().padStart(2, '0')}:${currentMinute.toString().padStart(2, '0')}`;
      
      // Check if any dose time is within 30 minutes
      const isPending = med.time.some(time => {
        const [hour, minute] = time.split(':').map(Number);
        const doseTime = new Date();
        doseTime.setHours(hour, minute, 0, 0);
        const diffMinutes = (doseTime.getTime() - now.getTime()) / (1000 * 60);
        return diffMinutes > 0 && diffMinutes <= 30;
      });

      // Check if any dose time has passed today
      const isMissed = med.time.some(time => {
        const [hour, minute] = time.split(':').map(Number);
        const doseTime = new Date();
        doseTime.setHours(hour, minute, 0, 0);
        return doseTime < now && med.status !== "completed";
      });

      if (isPending) return { ...med, status: "pending" };
      if (isMissed && med.status !== "completed") return { ...med, status: "missed" };
      if (med.status === "pending" && !isPending) return { ...med, status: "upcoming" };
      return med;
    }));
  };

  const calculateAdherenceRate = () => {
    const totalDoses = medications.reduce((sum, med) => sum + med.totalDoses, 0);
    const takenDoses = medications.reduce((sum, med) => sum + med.adherenceCount, 0);
    return totalDoses > 0 ? Math.round((takenDoses / totalDoses) * 100) : 0;
  };

  const handleTakeMedication = (medId: string) => {
    setMedications(prev => prev.map(med => {
      if (med.id === medId) {
        return {
          ...med,
          status: "completed",
          adherenceCount: med.adherenceCount + 1,
          totalDoses: med.totalDoses + 1
        };
      }
      return med;
    }));
  };

  const handleAddMedication = () => {
    if (!newMedication.name || !newMedication.dosage || !newMedication.frequency) {
      alert('Please fill in all required fields');
      return;
    }

    const validTimes = newMedication.time.filter(t => t !== "");
    if (validTimes.length === 0) {
      alert('Please add at least one dose time');
      return;
    }

    const med: Medication = {
      id: Date.now().toString(),
      name: newMedication.name,
      dosage: newMedication.dosage,
      frequency: newMedication.frequency,
      time: newMedication.time.filter(t => t !== ""),
      status: "upcoming",
      adherenceCount: 0,
      totalDoses: 0,
      instructions: newMedication.instructions,
      remindersEnabled: false,
      reminderAdvance: 15,
      startDate: new Date(newMedication.startDate),
      durationDays: parseInt(newMedication.durationDays) || undefined,
      endDate: newMedication.durationDays ? 
        new Date(new Date(newMedication.startDate).getTime() + (parseInt(newMedication.durationDays) - 1) * 24 * 60 * 60 * 1000) : 
        undefined
    };

    setMedications(prev => [...prev, med]);
    setNewMedication({
      name: "",
      dosage: "",
      frequency: "",
      time: [""],
      instructions: "",
      durationDays: "",
      startDate: new Date().toISOString().split('T')[0]
    });
    setShowAddForm(false);
  };

  const handleSetReminder = async () => {
    if (!selectedMed) return;
    
    // Request notification permission if not granted
    if (notificationPermission !== 'granted') {
      const granted = await requestNotificationPermission();
      if (!granted) {
        alert('Please enable notifications to use medication reminders.');
        return;
      }
    }

    // Enable reminders for the selected medication
    setMedications(prev => prev.map(med => {
      if (med.id === selectedMed) {
        return {
          ...med,
          remindersEnabled: true,
          reminderAdvance: reminderSettings.advance
        };
      }
      return med;
    }));

    setShowReminderForm(false);
    setSelectedMed("");
    alert(`Reminders enabled for medication! You'll be notified ${reminderSettings.advance} minutes before each dose.`);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed": return "bg-green-50 border-green-200 text-green-700";
      case "pending": return "bg-yellow-50 border-yellow-200 text-yellow-700";
      case "upcoming": return "bg-gray-50 border-gray-200 text-gray-600";
      case "missed": return "bg-red-50 border-red-200 text-red-700";
      default: return "bg-gray-50 border-gray-200";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed": return <Check className="w-4 h-4" />;
      case "pending": return <AlertCircle className="w-4 h-4" />;
      case "upcoming": return <Clock className="w-4 h-4" />;
      case "missed": return <AlertCircle className="w-4 h-4" />;
      default: return <Clock className="w-4 h-4" />;
    }
  };

  const adherenceRate = calculateAdherenceRate();

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-2">
          <Pill className="text-blue-500" size={32} />
          Medication Management
        </h1>
        <div className="flex gap-2">
          <Button onClick={() => setShowReminderForm(!showReminderForm)} variant="outline">
            <Bell className="mr-2" size={20} />
            Set Reminder
          </Button>
          <Button onClick={() => setShowAddForm(!showAddForm)}>
            <Plus className="mr-2" size={20} />
            Add Medication
          </Button>
        </div>
      </div>

      {showAddForm && (
        <Card>
          <CardHeader>
            <CardTitle>Add New Medication</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="medName">Medication Name</Label>
                <Input
                  id="medName"
                  placeholder="e.g., Aspirin"
                  value={newMedication.name}
                  onChange={(e) => setNewMedication(prev => ({ ...prev, name: e.target.value }))}
                />
              </div>
              <div>
                <Label htmlFor="dosage">Dosage</Label>
                <Input
                  id="dosage"
                  placeholder="e.g., 100mg"
                  value={newMedication.dosage}
                  onChange={(e) => setNewMedication(prev => ({ ...prev, dosage: e.target.value }))}
                />
              </div>
              <div>
                <Label htmlFor="frequency">Frequency</Label>
                <Select onValueChange={(value) => setNewMedication(prev => ({ ...prev, frequency: value }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select frequency" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Once daily">Once daily</SelectItem>
                    <SelectItem value="Twice daily">Twice daily</SelectItem>
                    <SelectItem value="Three times daily">Three times daily</SelectItem>
                    <SelectItem value="With meals">With meals</SelectItem>
                    <SelectItem value="As needed">As needed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Dose Times</Label>
                <div className="space-y-2">
                  {newMedication.time.map((time, index) => (
                    <div key={index} className="flex gap-2">
                      <Input
                        type="time"
                        value={time}
                        onChange={(e) => {
                          const newTimes = [...newMedication.time];
                          newTimes[index] = e.target.value;
                          setNewMedication(prev => ({ ...prev, time: newTimes }));
                        }}
                        placeholder="Select time"
                      />
                      {newMedication.time.length > 1 && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            const newTimes = newMedication.time.filter((_, i) => i !== index);
                            setNewMedication(prev => ({ ...prev, time: newTimes }));
                          }}
                        >
                          Remove
                        </Button>
                      )}
                    </div>
                  ))}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setNewMedication(prev => ({ ...prev, time: [...prev.time, ""] }))}
                  >
                    Add Time
                  </Button>
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  Add the times you need to take this medication each day
                </p>
              </div>
              <div>
                <Label htmlFor="instructions">Instructions</Label>
                <Input
                  id="instructions"
                  placeholder="e.g., Take with food"
                  value={newMedication.instructions}
                  onChange={(e) => setNewMedication(prev => ({ ...prev, instructions: e.target.value }))}
                />
              </div>
              <div>
                <Label htmlFor="startDate">Start Date</Label>
                <Input
                  id="startDate"
                  type="date"
                  value={newMedication.startDate}
                  onChange={(e) => setNewMedication(prev => ({ ...prev, startDate: e.target.value }))}
                />
              </div>
              <div>
                <Label htmlFor="duration">Duration (days)</Label>
                <Input
                  id="duration"
                  type="number"
                  placeholder="e.g., 10"
                  min="1"
                  max="365"
                  value={newMedication.durationDays}
                  onChange={(e) => setNewMedication(prev => ({ ...prev, durationDays: e.target.value }))}
                />
                <p className="text-xs text-gray-500 mt-1">
                  Optional: Leave empty for ongoing medication
                </p>
              </div>
            </div>
            <div className="flex gap-2 mt-4">
              <Button onClick={handleAddMedication}>Add Medication</Button>
              <Button variant="outline" onClick={() => setShowAddForm(false)}>Cancel</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {showReminderForm && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="w-5 h-5" />
              Set Medication Reminder
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {/* Notification Status */}
              <div className="p-3 bg-blue-50 rounded-lg">
                <div className="flex items-center gap-2 text-sm">
                  <Bell className="w-4 h-4 text-blue-500" />
                  <span className="font-medium">Notification Status:</span>
                  <Badge variant={notificationPermission === 'granted' ? 'default' : 'secondary'}>
                    {notificationPermission === 'granted' ? '✓ Enabled' : 
                     notificationPermission === 'denied' ? '✗ Blocked' : 'Not Set'}
                  </Badge>
                </div>
                {notificationPermission !== 'granted' && (
                  <p className="text-xs text-blue-600 mt-1">
                    You'll be asked to enable notifications when setting a reminder
                  </p>
                )}
              </div>

              <div>
                <Label>Select Medication</Label>
                <Select onValueChange={setSelectedMed}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose medication to remind" />
                  </SelectTrigger>
                  <SelectContent>
                    {medications.filter(med => !med.remindersEnabled).map(med => (
                      <SelectItem key={med.id} value={med.id}>
                        {med.name} ({med.dosage}) - {med.frequency}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {medications.filter(med => med.remindersEnabled).length > 0 && (
                  <p className="text-xs text-gray-500 mt-1">
                    {medications.filter(med => med.remindersEnabled).length} medication(s) already have reminders
                  </p>
                )}
              </div>

              <div>
                <Label>Remind me</Label>
                <Select value={reminderSettings.advance.toString()} onValueChange={(value) => 
                  setReminderSettings(prev => ({ ...prev, advance: parseInt(value) }))
                }>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="5">5 minutes before</SelectItem>
                    <SelectItem value="15">15 minutes before</SelectItem>
                    <SelectItem value="30">30 minutes before</SelectItem>
                    <SelectItem value="60">1 hour before</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center gap-2">
                <Checkbox 
                  id="sound" 
                  checked={reminderSettings.sound}
                  onCheckedChange={(checked) => 
                    setReminderSettings(prev => ({ ...prev, sound: !!checked }))
                  }
                />
                <Label htmlFor="sound" className="text-sm">Play sound with notification</Label>
                <Button 
                  type="button" 
                  variant="outline" 
                  size="sm" 
                  onClick={testReminderSound}
                  disabled={!reminderSettings.sound}
                >
                  Test Sound
                </Button>
              </div>

              <div className="flex items-center gap-2">
                <Checkbox 
                  id="persistent" 
                  checked={reminderSettings.persistent}
                  onCheckedChange={(checked) => 
                    setReminderSettings(prev => ({ ...prev, persistent: !!checked }))
                  }
                />
                <Label htmlFor="persistent" className="text-sm">Keep notification until dismissed</Label>
              </div>

              <div className="flex gap-2">
                <Button onClick={handleSetReminder} disabled={!selectedMed || medications.length === 0}>
                  <Bell className="w-4 h-4 mr-2" />
                  Enable Reminder
                </Button>
                <Button variant="outline" onClick={() => setShowReminderForm(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Today's Medications</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {medications.map(med => (
                <div key={med.id} className={`flex items-center justify-between p-3 rounded-lg border ${getStatusColor(med.status)}`}>
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      med.status === "completed" ? "bg-green-500" :
                      med.status === "pending" ? "bg-yellow-500" :
                      med.status === "missed" ? "bg-red-500" : "bg-gray-400"
                    }`}>
                      <span className="text-white text-xs">
                        {getStatusIcon(med.status)}
                      </span>
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">{med.name} {med.dosage}</span>
                        {med.remindersEnabled && (
                          <Badge variant="secondary" className="text-xs">
                            <Bell className="w-3 h-3 mr-1" />
                            Reminder On
                          </Badge>
                        )}
                      </div>
                      <div className="text-sm opacity-75">
                        {med.frequency} - {med.time.join(", ")}
                        {med.instructions && ` • ${med.instructions}`}
                        {med.remindersEnabled && ` • Alert ${med.reminderAdvance}min before`}
                      </div>
                      {med.durationDays && (
                        <div className="text-xs opacity-75">
                          Course: {med.durationDays} days 
                          {med.endDate && (
                            <span className="ml-1">
                              (Ends: {med.endDate.toLocaleDateString()})
                            </span>
                          )}
                        </div>
                      )}
                      {med.nextDose && med.status === "pending" && (
                        <div className="text-xs opacity-75">
                          Next dose: {med.nextDose.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {med.refills !== undefined && med.refills > 0 && (
                      <Badge variant="outline">{med.refills} refills</Badge>
                    )}
                    {med.status === "pending" && (
                      <Button size="sm" onClick={() => handleTakeMedication(med.id)}>
                        Take Now
                      </Button>
                    )}
                    {med.status === "missed" && (
                      <Button size="sm" variant="outline" onClick={() => handleTakeMedication(med.id)}>
                        Take Late
                      </Button>
                    )}
                    {med.status === "completed" && (
                      <span className="text-sm font-medium">✓ Taken</span>
                    )}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
        
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Adherence Rate</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center">
                <div className={`text-4xl font-bold ${
                  adherenceRate >= 80 ? "text-green-500" :
                  adherenceRate >= 60 ? "text-yellow-500" : "text-red-500"
                }`}>
                  {adherenceRate}%
                </div>
                <div className="text-sm text-gray-600">This week</div>
                <div className="mt-4 w-full bg-gray-200 rounded-full h-3">
                  <div className={`h-3 rounded-full ${
                    adherenceRate >= 80 ? "bg-green-500" :
                    adherenceRate >= 60 ? "bg-yellow-500" : "bg-red-500"
                  }`} style={{width: `${adherenceRate}%`}}></div>
                </div>
                <div className="mt-2 text-xs text-gray-500">
                  {medications.reduce((sum, med) => sum + med.adherenceCount, 0)} of {medications.reduce((sum, med) => sum + med.totalDoses, 0)} doses taken
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle>Quick Stats</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between">
                <span className="text-sm">Total Medications</span>
                <span className="font-semibold">{medications.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm">Due Today</span>
                <span className="font-semibold">{medications.filter(med => med.status === "pending" || med.status === "upcoming").length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm">Completed Today</span>
                <span className="font-semibold">{medications.filter(med => med.status === "completed").length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm">Missed Today</span>
                <span className="font-semibold text-red-500">{medications.filter(med => med.status === "missed").length}</span>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button className="w-full" onClick={() => setShowAddForm(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Add Medication
              </Button>
              <Button variant="outline" className="w-full" onClick={() => setShowReminderForm(true)}>
                <Bell className="mr-2 h-4 w-4" />
                Set Reminder
              </Button>
              <Button variant="outline" className="w-full" onClick={() => setShowRefillForm(true)}>
                <Calendar className="mr-2 h-4 w-4" />
                Refill Request
                {getPendingRefillCount() > 0 && (
                  <Badge variant="secondary" className="ml-2">
                    {getPendingRefillCount()} pending
                  </Badge>
                )}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      {showRefillForm && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="w-5 h-5" />
              Request Medication Refill
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <Label>Select Medication</Label>
                <Select onValueChange={(value) => setSelectedMed(value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose medication for refill" />
                  </SelectTrigger>
                  <SelectContent>
                    {medications.map(med => (
                      <SelectItem key={med.id} value={med.id}>
                        {med.name} ({med.dosage}) - {med.frequency}
                        {med.refills !== undefined && med.refills > 0 && (
                          <span className="ml-2 text-green-600">({med.refills} refills left)</span>
                        )}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {medications.length === 0 && (
                  <p className="text-xs text-gray-500 mt-1">
                    No medications available. Add medications first.
                  </p>
                )}
              </div>

              <div className="flex gap-2">
                <Button 
                  onClick={() => handleRefillRequest(selectedMed)} 
                  disabled={!selectedMed || medications.length === 0}
                >
                  <Calendar className="w-4 h-4 mr-2" />
                  Submit Refill Request
                </Button>
                <Button variant="outline" onClick={() => setShowRefillForm(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Refill Requests Status */}
      {refillRequests.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="w-5 h-5" />
              Refill Request Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {refillRequests.map((request, index) => (
                <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <div className="font-medium">{request.medicationName} ({request.dosage})</div>
                    <div className="text-sm text-gray-500">
                      Requested: {request.requestedDate.toLocaleDateString()}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={
                      request.status === 'pending' ? 'secondary' :
                      request.status === 'approved' ? 'default' : 'destructive'
                    }>
                      {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                    </Badge>
                    {request.status === 'pending' && (
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => handleApproveRefill(request.medicationId)}
                      >
                        Approve (Demo)
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
