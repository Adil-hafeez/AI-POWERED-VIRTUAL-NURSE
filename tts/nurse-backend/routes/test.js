import express from 'express';
import multer from 'multer';

const router = express.Router();

// Configure multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
    files: 1
  }
});

// Simple test endpoint to check audio upload
router.post('/test-audio', upload.single('audio'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'No audio file received'
      });
    }

    const { originalname, mimetype, size, buffer } = req.file;
    
    console.log('🎤 Test Audio Upload:');
    console.log(`- Filename: ${originalname}`);
    console.log(`- MIME Type: ${mimetype}`);
    console.log(`- Size: ${size} bytes`);
    console.log(`- Buffer length: ${buffer.length} bytes`);
    
    // Return success immediately without processing
    res.json({
      success: true,
      message: 'Audio file received successfully',
      details: {
        filename: originalname,
        mimetype: mimetype,
        size: size,
        bufferLength: buffer.length
      }
    });
    
  } catch (error) {
    console.error('❌ Test audio upload error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to process audio upload',
      details: error.message
    });
  }
});

export default router;
