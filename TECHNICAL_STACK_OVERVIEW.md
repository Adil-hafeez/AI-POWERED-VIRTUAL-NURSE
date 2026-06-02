# Integrated Nurse Project - Complete Technical Stack Overview

## 🏗️ **Project Architecture**

### **Multi-Service Architecture**
- **4 Main Applications**: Med Frontend, AR Interface, TTS Backend, Accessibility Agent
- **Microservices**: Independent AI/ML services with dedicated APIs
- **Cross-Platform**: Web, AR/VR, and Mobile accessibility

---

## 🎯 **Feature Breakdown & Technical Stack**

### **1. Interactive Medical Consultation (Port 9002)**
**Frontend Framework**: Next.js 14.2.5 with React 18.3.1
- **UI Components**: Radix UI (complete component library)
- **Styling**: Tailwind CSS 3.4.18 with animations
- **Forms**: React Hook Form 7.54.2 with Zod validation
- **State Management**: React hooks + Context API

**AI/ML Framework**: Google Genkit 1.14.1
- **LLM**: Gemini 2.5 Flash (Google Generative AI)
- **Speech-to-Text**: Google Cloud Speech API
- **Text-to-Speech**: Gemini 2.5 Flash Preview TTS
- **Audio Processing**: WAV encoding with Node.js wav library

**Advanced Features**:
- **Voice Input**: Web Speech Recognition API
- **Voice Output**: Real-time TTS with audio streaming
- **Markdown Rendering**: Custom parser for medical responses
- **Error Handling**: Comprehensive timeout and retry logic

---

### **2. AR/VR 3D Nurse Interface (Port 5173)**
**3D Framework**: React Three Fiber 8.13.3 + Three.js 0.153.0
- **3D Model**: Ready Player Me (GLB format - nurse-audio.glb)
- **3D Helpers**: @react-three/drei 9.75.0 (controls, animations, loaders)
- **XR Support**: @react-three/xr 5.7.1 (WebXR compatibility)
- **Animation**: GSAP 3.13.0 (smooth transitions)
- **UI Controls**: Leva 0.9.35 (real-time parameter adjustment)

**Build Tools**: Vite 4.1.0 with React plugin
**Styling**: Tailwind CSS 3.3.3 with PostCSS

**Backend Integration**: Express.js API proxy to TTS services

---

### **3. TTS/STT Backend Service (Port 3001)**
**Runtime**: Node.js with ES modules
**Framework**: Express.js 4.18.2
**AI Services**:
- **Google Cloud Speech-to-Text**: v7.2.1 (WebM/Opus, WAV, MP3)
- **Google Cloud Text-to-Speech**: v6.4.0 (Neural voices)
- **Google Generative AI**: v0.24.1 (Gemini models)
- **ElevenLabs**: v1.2.0 (Alternative TTS)

**Audio Processing**:
- **Formats**: WebM/Opus, WAV, MP3, PCM
- **Streaming**: Real-time audio chunk processing
- **Encoding**: Base64 encoding for API transmission

---

### **4. Accessibility Agent (Python)**
**Framework**: Streamlit 1.32.0 (Web app framework)
**AI Services**:
- **Google Cloud Speech**: v2.33.0
- **Google Cloud TTS**: v2.29.0
- **Google Cloud Firestore**: v2.21.0 (Database)
- **Firebase Admin**: v6.0.0 (Authentication)

**Geolocation & Mapping**:
- **Geopy**: v2.4.1 (Address geocoding)
- **Folium**: v0.15.1 (Interactive maps)
- **Streamlit Folium**: v0.15.1 (Map integration)

**Security**:
- **Python JOSE**: v3.3.0 (JWT tokens)
- **Passlib**: v1.7.4 (Password hashing)
- **Python Multipart**: v0.0.5 (File uploads)

---

## 🧬 **Advanced AI/ML Features**

### **Genomic Data Analysis**
- **Input**: VCF (Variant Call Format) files
- **Processing**: Gemini AI for genetic variant interpretation
- **Output**: Personalized drug response predictions
- **Validation**: Zod schema for type safety

### **Computer Vision - Vital Signs Detection**
- **Framework**: TensorFlow.js 4.22.0
- **Models**: 
  - Face Landmarks Detection v1.0.6
  - Hand Pose Detection v2.0.1
- **MediaPipe**: Face mesh for facial analysis
- **OpenCV.js**: v1.2.1 (Image processing)

**Detected Metrics**:
- Heart rate variability
- Blood pressure estimation
- Temperature monitoring
- Oxygen saturation
- Stress level analysis

### **Emotion Analysis**
- **Model**: Gemini AI facial emotion recognition
- **API**: Custom `/api/gemini/emotion-analysis` endpoint
- **Output**: Emotional state with confidence scores

---

## 🔧 **Development & Build Tools**

### **Frontend Build Stack**
- **Bundler**: Vite 4.1.0 (AR) / Next.js (Med)
- **Transpiler**: TypeScript 5.0.0
- **CSS**: PostCSS 8.5.6 + Autoprefixer 10.4.22
- **Linting**: ESLint with Next.js configuration

### **Package Management**
- **Frontend**: npm with package-lock.json
- **Backend**: npm with nodemon for development
- **Python**: pip with requirements.txt

---

## 🌐 **APIs & External Services**

### **Google Cloud Platform**
- **Generative AI**: Gemini 2.5 Flash, Gemini 2.5 Flash Preview TTS
- **Speech Services**: Speech-to-Text, Text-to-Speech
- **Maps**: Google Places API, Geocoding API
- **Authentication**: Google Auth Library

### **Real-time Features**
- **WebRTC**: Audio streaming capabilities
- **WebSocket**: Real-time communication (planned)
- **Service Workers**: Offline functionality

---

## 📱 **Cross-Platform Compatibility**

### **Web Standards**
- **WebXR**: VR/AR headset support
- **Web Audio**: Advanced audio processing
- **MediaDevices**: Camera/microphone access
- **Web Components**: Custom element support

### **Mobile Optimization**
- **PWA**: Service worker ready
- **Responsive**: Mobile-first design
- **Touch**: Gesture recognition
- **Performance**: Optimized bundle sizes

---

## 🔐 **Security & Compliance**

### **Data Protection**
- **JWT**: JSON Web Token authentication
- **HTTPS**: SSL/TLS encryption
- **CORS**: Cross-origin resource sharing
- **Input Validation**: Zod schema validation

### **Medical Compliance**
- **HIPAA**: Data handling guidelines
- **FDA**: Software as medical device considerations
- **GDPR**: Privacy by design

---

## 📊 **Data Storage & Management**

### **Real-time Database**
- **Firestore**: NoSQL document database
- **Firebase**: Authentication and hosting
- **Local Storage**: Client-side caching

### **File Handling**
- **Multer**: File upload middleware
- **Express File Upload**: Large file support
- **Base64**: Audio encoding for transmission

---

## 🚀 **Performance Optimizations**

### **Frontend**
- **Code Splitting**: Dynamic imports
- **Lazy Loading**: Component-level splitting
- **Caching**: Service worker implementation
- **Bundle Optimization**: Tree shaking

### **Backend**
- **Connection Pooling**: Database connections
- **Rate Limiting**: API protection
- **Timeouts**: Prevent hanging requests
- **Compression**: Gzip response compression

---

## 🎨 **UI/UX Technologies**

### **Design System**
- **Radix UI**: Accessible component library
- **Lucide React**: Icon system (475+ icons)
- **Tailwind CSS**: Utility-first styling
- **Framer Motion**: Animation library (integrated)

### **Accessibility**
- **WCAG 2.1**: AA compliance
- **Screen Reader**: ARIA labels
- **Keyboard Navigation**: Full keyboard support
- **Color Contrast**: 4.5:1 minimum ratio

---

## 📈 **Analytics & Monitoring**

### **Error Tracking**
- **Sentry**: Error monitoring (planned)
- **Console Logging**: Structured logging
- **Performance Metrics**: Core Web Vitals

### **Usage Analytics**
- **Custom Events**: User interaction tracking
- **API Metrics**: Response time monitoring
- **Health Checks**: Service availability

---

## 🔮 **Future Technologies**

### **AI/ML Roadmap**
- **Federated Learning**: Privacy-preserving ML
- **Edge Computing**: On-device processing
- **Advanced NLP**: Medical terminology understanding
- **Predictive Analytics**: Health risk assessment

### **Extended Reality**
- **AR Overlays**: Medical information display
- **VR Training**: Medical procedure simulation
- **Haptic Feedback**: Touch response integration

---

## 📋 **Summary Matrix**

| Feature | Frontend | Backend | AI/ML | Database | APIs |
|----------|-----------|----------|---------|----------|-------|
| Consultation | Next.js | Express | Gemini AI | Firestore | Google Cloud |
| AR Interface | React Three | Express | Gemini AI | - | Google Cloud |
| TTS/STT | React | Node.js | Google Speech | - | Google Cloud |
| Genomics | Next.js | Express | Gemini AI | - | Google Cloud |
| Vital Signs | TensorFlow | - | MediaPipe | - | Web APIs |
| Accessibility | Streamlit | Python | Google AI | Firestore | Google Maps |

This comprehensive stack represents a cutting-edge healthcare technology platform combining AI, AR/VR, real-time communication, and advanced medical analysis capabilities.
