// Paste this directly into your browser console to test the microphone

async function testMicrophone() {
  console.log('🧪 Testing microphone...');
  try {
    // Check if browser supports microphone
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      console.error('❌ Microphone not supported in this browser');
      return false;
    }
    
    console.log('🎤 Requesting microphone access...');
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    console.log('✅ Microphone access granted');
    
    // Check if we got audio tracks
    const audioTracks = stream.getAudioTracks();
    console.log(`🎤 Audio tracks found: ${audioTracks.length}`);
    
    if (audioTracks.length === 0) {
      console.error('❌ No audio tracks found');
      return false;
    }
    
    // Test recording
    console.log('🎤 Testing MediaRecorder...');
    const recorder = new MediaRecorder(stream);
    const chunks = [];
    
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) {
        chunks.push(e.data);
        console.log(`🧪 Audio chunk: ${e.data.size} bytes`);
      }
    };
    
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: 'audio/webm' });
      console.log(`🧪 Recording complete: ${blob.size} bytes total`);
      
      // Clean up
      stream.getTracks().forEach(track => track.stop());
      console.log('🎤 Microphone test completed successfully!');
    };
    
    recorder.start();
    console.log('🎤 Recording for 3 seconds...');
    
    setTimeout(() => {
      recorder.stop();
    }, 3000);
    
    return true;
  } catch (error) {
    console.error('❌ Microphone test failed:', error);
    console.error('Error name:', error.name);
    console.error('Error message:', error.message);
    return false;
  }
}

// Run the test
testMicrophone();
