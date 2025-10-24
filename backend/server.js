require('dotenv').config({ path: '../.env' });

const express = require('express');
const cors = require('cors');
const axios = require('axios');
const https = require('https');
const fs = require('fs');
const path = require('path');
const AWS = require('aws-sdk');
const { RtcTokenBuilder, RtcRole } = require('agora-token');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

const s3 = new AWS.S3({
  accessKeyId: process.env.RECORDING_ACCESS_KEY,
  secretAccessKey: process.env.RECORDING_SECRET_KEY,
  region: process.env.AWS_REGION || 'us-east-1'
});

const SESSIONS_FILE = path.join(__dirname, 'recording-sessions.json');
const S3_OPERATIONS_FILE = path.join(__dirname, 's3-operations.json');

const loadRecordingSessions = () => {
  try {
    if (fs.existsSync(SESSIONS_FILE)) {
      const data = fs.readFileSync(SESSIONS_FILE, 'utf8');
      return JSON.parse(data);
    }
  } catch (error) {
    console.error('Error loading recording sessions:', error);
  }
  return {};
};

const saveRecordingSessions = (sessions) => {
  try {
    fs.writeFileSync(SESSIONS_FILE, JSON.stringify(sessions, null, 2));
  } catch (error) {
    console.error('Error saving recording sessions:', error);
  }
};

const addRecordingSession = (channelName, sessionData) => {
  const sessions = loadRecordingSessions();
  sessions[channelName] = sessionData;
  saveRecordingSessions(sessions);
};

const getRecordingSession = (channelName) => {
  const sessions = loadRecordingSessions();
  return sessions[channelName];
};

const removeRecordingSession = (channelName) => {
  const sessions = loadRecordingSessions();
  delete sessions[channelName];
  saveRecordingSessions(sessions);
};

const loadS3Operations = () => {
  try {
    if (fs.existsSync(S3_OPERATIONS_FILE)) {
      const data = fs.readFileSync(S3_OPERATIONS_FILE, 'utf8');
      return JSON.parse(data);
    }
  } catch (error) {
    console.error('Error loading S3 operations:', error);
  }
  return [];
};

const saveS3Operations = (operations) => {
  try {
    fs.writeFileSync(S3_OPERATIONS_FILE, JSON.stringify(operations, null, 2));
  } catch (error) {
    console.error('Error saving S3 operations:', error);
  }
};

const addS3Operation = (operationData) => {
  const operations = loadS3Operations();
  operations.push({
    ...operationData,
    timestamp: new Date().toISOString()
  });
  saveS3Operations(operations);
};

const AGORA_RECORDING_API_BASE = 'https://api.agora.io/v1/apps';

const getAuthHeader = () => {
  return process.env.AGORA_AUTHORIZATION || `Basic ${Buffer.from(`${process.env.AGORA_APP_ID}:${process.env.AGORA_APP_CERTIFICATE}`).toString('base64')}`;
};

app.post('/api/recording/start', async (req, res) => {
  console.log('\n=== START RECORDING REQUEST ===');
  console.log('Request body:', JSON.stringify(req.body, null, 2));
  
  const { channelName, uid, recordingToken } = req.body;

  if (!channelName) {
    console.log('ERROR: Channel name is required');
    return res.status(400).json({ error: 'Channel name is required' });
  }

  const existingSession = getRecordingSession(channelName);
  console.log('Existing session check:', JSON.stringify(existingSession, null, 2));
  
  if (existingSession && existingSession.status === 'recording') {
    console.log('WARNING: Recording already active for channel:', channelName);
    return res.status(409).json({ error: 'Recording already active for this channel' });
  }

  let finalRecordingToken = recordingToken;
  const recordingUid = "999";
  
  if (!finalRecordingToken) {
    console.log('No recording token provided, generating new one...');
    const tokenExpirationInSecond = 3600;
    const privilegeExpirationInSecond = 3600;

    console.log('\n=== GENERATING RECORDING TOKEN ===');
    console.log('Channel:', channelName);
    console.log('Recording UID:', recordingUid);

    finalRecordingToken = RtcTokenBuilder.buildTokenWithUid(
      process.env.AGORA_APP_ID,
      process.env.AGORA_APP_CERTIFICATE,
      channelName,
      recordingUid,
      RtcRole.PUBLISHER,
      tokenExpirationInSecond,
      privilegeExpirationInSecond
    );

    console.log('Generated recording token:', finalRecordingToken.substring(0, 50) + '...');
  } else {
    console.log('\n=== USING PROVIDED RECORDING TOKEN ===');
    console.log('Channel:', channelName);
    console.log('Recording UID:', recordingUid);
    console.log('Provided token:', finalRecordingToken.substring(0, 50) + '...');
  }

  try {
    const acquireUrl = `${AGORA_RECORDING_API_BASE}/${process.env.AGORA_APP_ID}/cloud_recording/acquire`;
    const acquirePayload = {
      cname: channelName,
      uid: recordingUid,
      clientRequest: {
        resourceExpiredHour: 24,
        scene: 0
      }
    };

    console.log('\n=== ACQUIRE REQUEST ===');
    console.log('URL:', acquireUrl);
    console.log('Payload:', JSON.stringify(acquirePayload, null, 2));

    const acquireResponse = await axios.post(acquireUrl, acquirePayload, {
      headers: {
        'Authorization': getAuthHeader(),
        'Content-Type': 'application/json'
      }
    });

    console.log('=== ACQUIRE RESPONSE ===');
    console.log('Status:', acquireResponse.status);
    console.log('Data:', JSON.stringify(acquireResponse.data, null, 2));

    const resourceId = acquireResponse.data.resourceId;
    console.log('Acquired resourceId:', resourceId);

    const startUrl = `${AGORA_RECORDING_API_BASE}/${process.env.AGORA_APP_ID}/cloud_recording/resourceid/${resourceId}/mode/mix/start`;
    const recordingConfig = {
      cname: channelName,
      uid: recordingUid, // Use dedicated recording UID
      clientRequest: {
        token: finalRecordingToken, // Use the recording token (provided or generated)
        recordingConfig: {
          maxIdleTime: 120, // Stop recording if channel is idle for 120 seconds
          streamTypes: 2, // Record both audio and video (0=audio only, 1=video only, 2=audio+video)
          channelType: 0, // 0 for communication channel, 1 for live broadcast
          audioProfile: 1, // Audio profile (0=basic, 1=standard, 2=high quality)
          videoStreamType: 0, // 0=high stream, 1=low stream
          subscribeVideoUids: ["#allstream#"], // Record all video streams
          subscribeAudioUids: ["#allstream#"], // Record all audio streams
          subscribeUidGroup: 0, // Subscribe to all users
          transcodingConfig: {
            width: 1920, // Output video width
            height: 1080, // Output video height
            fps: 30, // Frame rate
            bitrate: 2000, // Video bitrate in Kbps
            maxResolutionUid: "1", // UID of the user with the highest resolution
            mixedVideoLayout: 1, // Layout type: 0=floating, 1=best fit, 2=vertical
            backgroundColor: "#000000" // Background color in hex
          }
        },
        recordingFileConfig: {
          avFileType: ["hls", "mp4"] // Generate both HLS and MP4 files
        },
        storageConfig: {
          vendor: parseInt(process.env.RECORDING_VENDOR) || 1,
          region: parseInt(process.env.RECORDING_REGION) || 0,
          bucket: process.env.RECORDING_BUCKET || "your-bucket-name",
          accessKey: process.env.RECORDING_ACCESS_KEY || "your-access-key",
          secretKey: process.env.RECORDING_SECRET_KEY || "your-secret-key",
          fileNamePrefix: ['directory1', 'directory2'] // Add file name prefix for better organization
        }
      }
    };

    console.log('\n=== START REQUEST ===');
    console.log('URL:', startUrl);
    console.log('Payload:', JSON.stringify(recordingConfig, null, 2));

    const startResponse = await axios.post(startUrl, recordingConfig, {
      headers: {
        'Authorization': getAuthHeader(),
        'Content-Type': 'application/json'
      }
    });

    console.log('=== START RESPONSE ===');
    console.log('Status:', startResponse.status);
    console.log('Data:', JSON.stringify(startResponse.data, null, 2));

    const { sid } = startResponse.data;
    console.log('Received sid:', sid);

    const sessionData = {
      resourceId: resourceId,
      sid: sid,
      startTime: new Date().toISOString(),
      status: 'recording',
      mode: 'mix',
      channelName: channelName,
      uid: recordingUid
    };
    
    console.log('Storing session data:', JSON.stringify(sessionData, null, 2));
    addRecordingSession(channelName, sessionData);

    const responseData = {
      success: true,
      message: 'Composite recording started successfully',
      data: {
        resourceId: resourceId,
        sid: sid,
        channelName,
        mode: 'mix'
      }
    };

    console.log('=== SENDING START RESPONSE ===');
    console.log('Response:', JSON.stringify(responseData, null, 2));
    
    res.json(responseData);

  } catch (error) {
    console.error('=== START RECORDING ERROR ===');
    console.error('Error details:', error);
    console.error('Error response:', error.response?.data);
    console.error('Error status:', error.response?.status);
    
    res.status(500).json({
      error: 'Failed to start recording',
      details: error.response?.data || error.message,
      fullError: error
    });
  }
});

app.post('/api/recording/stop', async (req, res) => {
  console.log('\n=== STOP RECORDING REQUEST ===');
  console.log('Request body:', JSON.stringify(req.body, null, 2));
  
  const { channelName } = req.body;

  if (!channelName) {
    console.log('ERROR: Channel name is required');
    return res.status(400).json({ error: 'Channel name is required' });
  }

  const recordingSession = getRecordingSession(channelName);
  console.log('Found recording session:', JSON.stringify(recordingSession, null, 2));
  
  if (!recordingSession) {
    console.log('WARNING: No recording session found for channel:', channelName);
    return res.status(404).json({ error: 'No recording session found for this channel' });
  }

  console.log(`Stopping composite recording for channel: ${channelName}`);

  const stopUrl = `${AGORA_RECORDING_API_BASE}/${process.env.AGORA_APP_ID}/cloud_recording/resourceid/${recordingSession.resourceId}/sid/${recordingSession.sid}/mode/mix/stop`;
  const stopConfig = {
    cname: channelName,
    uid: recordingSession.uid || "999",
    clientRequest: {}
  };

  console.log('\n=== STOP REQUEST ===');
  console.log('URL:', stopUrl);
  console.log('Payload:', JSON.stringify(stopConfig, null, 2));

  try {
    // Stop composite recording API call
    const stopResponse = await axios.post(stopUrl, stopConfig, {
      headers: {
        'Authorization': getAuthHeader(),
        'Content-Type': 'application/json'
      }
    });

    console.log('=== STOP RESPONSE ===');
    console.log('Status:', stopResponse.status);
    console.log('Data:', JSON.stringify(stopResponse.data, null, 2));

    const updatedSession = {
      ...recordingSession,
      status: 'stopped',
      endTime: new Date().toISOString(),
      fileList: stopResponse.data.serverResponse?.fileList || []
    };

    addRecordingSession(channelName, updatedSession);
    
    const startTime = new Date(recordingSession.startTime);
    const endTime = new Date(updatedSession.endTime);
    const duration = endTime - startTime;

    const responseData = {
      success: true,
      message: 'Composite recording stopped successfully',
      data: {
        channelName,
        duration: duration,
        fileList: updatedSession.fileList,
        recordingSession: updatedSession
      }
    };

    console.log('=== SENDING RESPONSE ===');
    console.log('Response:', JSON.stringify(responseData, null, 2));
    
    res.json(responseData);

    setTimeout(() => {
      removeRecordingSession(channelName);
      console.log('Removed recording session from active sessions');
    }, 1000);

  } catch (error) {
    console.error('=== STOP RECORDING ERROR ===');
    console.error('Error details:', error);
    console.error('Error response:', error.response?.data);
    console.error('Error status:', error.response?.status);
    
    res.status(500).json({
      error: 'Failed to stop recording',
      details: error.response?.data || error.message,
      fullError: error
    });
  }
});

app.get('/api/recording/query/:channelName', async (req, res) => {
  console.log('\n=== QUERY RECORDING REQUEST ===');
  const { channelName } = req.params;
  console.log('Channel name:', channelName);

  const recordingSession = getRecordingSession(channelName);
  console.log('Local recording session:', JSON.stringify(recordingSession, null, 2));

  if (!recordingSession) {
    console.log('WARNING: No recording session found in local storage');
    return res.status(404).json({ 
      error: 'No recording session found for this channel',
      isRecording: false,
      data: null,
      channelName: channelName
    });
  }

  console.log(`Querying Agora API for recording status of channel: ${channelName}`);
  console.log('Using resourceId:', recordingSession.resourceId);
  console.log('Using sid:', recordingSession.sid);

  const queryUrl = `${AGORA_RECORDING_API_BASE}/${process.env.AGORA_APP_ID}/cloud_recording/resourceid/${recordingSession.resourceId}/sid/${recordingSession.sid}/mode/mix/query`;

  console.log('\n=== QUERY REQUEST ===');
  console.log('URL:', queryUrl);

  try {
    const queryResponse = await axios.get(queryUrl, {
      headers: {
        'Authorization': getAuthHeader(),
        'Content-Type': 'application/json'
      }
    });

    console.log('=== QUERY RESPONSE SUCCESS ===');
    console.log('Status:', queryResponse.status);
    console.log('Data:', JSON.stringify(queryResponse.data, null, 2));

    const serverResponse = queryResponse.data.serverResponse;
    const isActive = serverResponse && (serverResponse.status === 4 || serverResponse.status === 5);

    console.log('Server response status:', serverResponse?.status);
    console.log('Is recording active:', isActive);

    const updatedSession = {
      ...recordingSession,
      lastQueried: new Date().toISOString(),
      agoraStatus: serverResponse?.status,
      agoraFileList: serverResponse?.fileList || [],
      isActive: isActive
    };

    addRecordingSession(channelName, updatedSession);

    const responseData = {
      success: true,
      message: 'Recording status queried successfully from Agora API',
      isRecording: isActive,
      data: {
        local: recordingSession,
        agora: queryResponse.data,
        combined: updatedSession
      }
    };

    console.log('=== SENDING QUERY RESPONSE ===');
    console.log('Response:', JSON.stringify(responseData, null, 2));
    
    res.json(responseData);

  } catch (agoraError) {
    console.error('=== AGORA API QUERY ERROR ===');
    console.error('Error details:', agoraError);
    console.error('Error response data:', agoraError.response?.data);
    console.error('Error status:', agoraError.response?.status);
    console.error('Error headers:', agoraError.response?.headers);
    
    if (agoraError.response?.status === 404) {
      console.warn('Recording worker not found in Agora API');
      
      const updatedSession = {
        ...recordingSession,
        status: 'stopped_unexpected',
        lastQueried: new Date().toISOString(),
        agoraError: 'Worker not found',
        isActive: false
      };
      
      addRecordingSession(channelName, updatedSession);
      
      const responseData = {
        success: false,
        message: 'Recording worker not found in Agora API',
        isRecording: false,
        data: {
          local: recordingSession,
          error: 'Recording worker not found',
          combined: updatedSession
        }
      };

      console.log('=== SENDING 404 RESPONSE ===');
      console.log('Response:', JSON.stringify(responseData, null, 2));
      
      return res.json(responseData);
    }

    const errorResponse = {
      success: false,
      message: 'Failed to query Agora API',
      isRecording: recordingSession.status === 'recording',
      data: {
        local: recordingSession,
        error: agoraError.response?.data || agoraError.message,
        fullError: agoraError
      }
    };

    console.log('=== SENDING ERROR RESPONSE ===');
    console.log('Response:', JSON.stringify(errorResponse, null, 2));
    
    res.status(500).json(errorResponse);
  }
});

app.get('/api/recording/status/:channelName', (req, res) => {
  const { channelName } = req.params;
  const recordingSession = getRecordingSession(channelName);

  if (!recordingSession) {
    return res.json({
      isRecording: false,
      message: 'No recording session found'
    });
  }

  res.json({
    isRecording: recordingSession.status === 'recording',
    data: recordingSession
  });
});

app.get('/api/s3/test-upload', async (req, res) => {
  try {
    const testContent = `Test file uploaded at ${new Date().toISOString()}\nS3 Configuration Test\nBucket: ${process.env.RECORDING_BUCKET}`;
    const fileName = `test-files/sample-${Date.now()}.txt`;

    console.log(`Testing S3 upload to bucket: ${process.env.RECORDING_BUCKET}`);

    const uploadParams = {
      Bucket: process.env.RECORDING_BUCKET,
      Key: fileName,
      Body: testContent,
      ContentType: 'text/plain'
    };

    const uploadResult = await s3.upload(uploadParams).promise();

    addS3Operation({
      operation: 'upload',
      fileName: fileName,
      bucket: process.env.RECORDING_BUCKET,
      location: uploadResult.Location,
      key: uploadResult.Key,
      success: true
    });

    res.json({
      success: true,
      message: 'Test file uploaded successfully to S3',
      data: {
        fileName: fileName,
        location: uploadResult.Location,
        bucket: process.env.RECORDING_BUCKET,
        key: uploadResult.Key
      }
    });

  } catch (error) {
    console.error('Error uploading to S3:', error);
    
    addS3Operation({
      operation: 'upload',
      fileName: `test-files/sample-${Date.now()}.txt`,
      bucket: process.env.RECORDING_BUCKET,
      success: false,
      error: error.message
    });

    res.status(500).json({
      error: 'Failed to upload to S3',
      details: error.message
    });
  }
});

app.get('/api/s3/test-download/:fileName', async (req, res) => {
  try {
    const { fileName } = req.params;
    const fullKey = `test-files/${fileName}`;

    console.log(`Testing S3 download from bucket: ${process.env.RECORDING_BUCKET}, key: ${fullKey}`);

    const downloadParams = {
      Bucket: process.env.RECORDING_BUCKET,
      Key: fullKey
    };

    const downloadResult = await s3.getObject(downloadParams).promise();

    addS3Operation({
      operation: 'download',
      fileName: fullKey,
      bucket: process.env.RECORDING_BUCKET,
      success: true,
      contentLength: downloadResult.ContentLength
    });

    res.set({
      'Content-Type': downloadResult.ContentType || 'text/plain',
      'Content-Disposition': `attachment; filename="${fileName}"`
    });

    res.send(downloadResult.Body);

  } catch (error) {
    console.error('Error downloading from S3:', error);
    
    addS3Operation({
      operation: 'download',
      fileName: `test-files/${req.params.fileName}`,
      bucket: process.env.RECORDING_BUCKET,
      success: false,
      error: error.message
    });

    res.status(500).json({
      error: 'Failed to download from S3',
      details: error.message
    });
  }
});

app.get('/api/s3/operations', (req, res) => {
  const operations = loadS3Operations();
  res.json({
    success: true,
    data: operations,
    total: operations.length
  });
});

app.get('/api/recording/sessions', (req, res) => {
  const allSessions = loadRecordingSessions();
  const sessions = Object.entries(allSessions).map(([channelName, session]) => ({
    channelName,
    ...session
  }));

  res.json({
    sessions,
    total: sessions.length
  });
});

app.get('/api/recording/verify-config', async (req, res) => {
  try {
    console.log('Verifying recording configuration...');
    
    const requiredVars = [
      'AGORA_APP_ID',
      'AGORA_APP_CERTIFICATE', 
      'RECORDING_BUCKET',
      'RECORDING_ACCESS_KEY',
      'RECORDING_SECRET_KEY'
    ];
    
    const missingVars = requiredVars.filter(varName => !process.env[varName]);
    
    if (missingVars.length > 0) {
      return res.status(400).json({
        success: false,
        error: 'Missing required environment variables',
        missing: missingVars
      });
    }
    
    let s3Status = 'unknown';
    try {
      await s3.headBucket({ Bucket: process.env.RECORDING_BUCKET }).promise();
      s3Status = 'accessible';
    } catch (s3Error) {
      console.error('S3 bucket test failed:', s3Error.message);
      s3Status = 'failed: ' + s3Error.message;
    }
    
    let agoraStatus = 'unknown';
    try {
      const testResponse = await axios.post(
        `${AGORA_RECORDING_API_BASE}/${process.env.AGORA_APP_ID}/cloud_recording/acquire`,
        {
          cname: 'test-config-channel',
          uid: '999',
          clientRequest: {
            resourceExpiredHour: 1,
            scene: 1
          }
        },
        {
          headers: {
            'Authorization': getAuthHeader(),
            'Content-Type': 'application/json'
          }
        }
      );
      
      agoraStatus = 'accessible';
      console.log('Agora API test successful:', testResponse.data);
      
    } catch (agoraError) {
      console.error('Agora API test failed:', agoraError.message);
      agoraStatus = 'failed: ' + agoraError.message;
    }
    
    res.json({
      success: true,
      message: 'Recording configuration verified',
      configuration: {
        agora: {
          appId: process.env.AGORA_APP_ID,
          hasCertificate: !!process.env.AGORA_APP_CERTIFICATE,
          hasToken: !!process.env.AGORA_TOKEN,
          status: agoraStatus
        },
        s3: {
          bucket: process.env.RECORDING_BUCKET,
          region: process.env.AWS_REGION,
          hasAccessKey: !!process.env.RECORDING_ACCESS_KEY,
          hasSecretKey: !!process.env.RECORDING_SECRET_KEY,
          status: s3Status
        },
        apiEndpoints: AGORA_RECORDING_API_BASE
      }
    });
    
  } catch (error) {
    console.error('Error verifying configuration:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to verify configuration',
      details: error.message
    });
  }
});

app.post('/api/token/generate', (req, res) => {
  try {
    const { channelName, uid, role } = req.body;

    if (!channelName) {
      return res.status(400).json({ 
        error: 'Channel name is required',
        details: 'Please provide a valid channel name'
      });
    }

    if (!uid) {
      return res.status(400).json({ 
        error: 'User ID is required',
        details: 'Please provide a valid user ID (number or string)'
      });
    }

    if (!role || (role !== 'teacher' && role !== 'student' && role !== 'recording')) {
      return res.status(400).json({ 
        error: 'Role is required',
        details: 'Role must be "teacher", "student", or "recording"'
      });
    }

    const appId = process.env.AGORA_APP_ID;
    const appCertificate = process.env.AGORA_APP_CERTIFICATE;

    console.log("App Id:", appId);
    console.log("App Certificate:", appCertificate);
    
    if (!appId || appId === "" || !appCertificate || appCertificate === "") {
      return res.status(500).json({
        error: 'Server configuration error',
        details: 'AGORA_APP_ID and AGORA_APP_CERTIFICATE must be set'
      });
    }

    const agoraRole = RtcRole.PUBLISHER;

    const tokenExpirationInSecond = 3600;
    const privilegeExpirationInSecond = 3600;

    console.log('\n=== TOKEN GENERATION ===');
    console.log('Channel:', channelName);
    console.log('UID:', uid);
    console.log('Role:', role, '-> Agora Role:', agoraRole);

    const finalUid = role === 'recording' ? "999" : uid;

    const token = RtcTokenBuilder.buildTokenWithUid(
      appId, 
      appCertificate, 
      channelName, 
      finalUid, 
      agoraRole, 
      tokenExpirationInSecond, 
      privilegeExpirationInSecond
    );

    console.log('Generated token:', token.substring(0, 50) + '...');

    res.json({
      success: true,
      data: {
        token: token,
        appId: appId,
        channelName: channelName,
        uid: finalUid,
        role: role,
        expiresAt: new Date(Date.now() + (tokenExpirationInSecond * 1000)).toISOString(),
        expiresIn: tokenExpirationInSecond
      }
    });

  } catch (error) {
    console.error('Error generating token:', error);
    res.status(500).json({
      error: 'Failed to generate token',
      details: error.message
    });
  }
});

app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    error: 'Something went wrong!',
    details: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Route not found'
  });
});

app.listen(PORT, () => {
  console.log(`Agora Classroom Backend server is running on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
  console.log(`Recording API: http://localhost:${PORT}/api/recording`);
});

const httpsOptions = {
  key: fs.readFileSync(path.join(__dirname, '../localhost+2-key.pem')),
  cert: fs.readFileSync(path.join(__dirname, '../localhost+2.pem'))
};

const httpsServer = https.createServer(httpsOptions, app);
const HTTPS_PORT = process.env.HTTPS_PORT || 3002;

httpsServer.listen(HTTPS_PORT, () => {
  console.log(`HTTPS Server is running on port ${HTTPS_PORT}`);
  console.log(`HTTPS Health check: https://localhost:${HTTPS_PORT}/health`);
  console.log(`HTTPS Recording API: https://localhost:${HTTPS_PORT}/api/recording`);
});

module.exports = app;