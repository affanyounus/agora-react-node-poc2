# Agora Classroom Backend

Simple Node.js Express server for handling Agora classroom recording functionality.

## Setup

1. Install dependencies:
```bash
cd backend
npm install
```

2. Configure environment variables:
```bash
cp .env.example .env
# Edit .env with your Agora credentials
```

3. Start the server:
```bash
# Development mode with auto-restart
npm run dev

# Production mode
npm start
```

## Environment Variables

- `AGORA_APP_ID`: Your Agora App ID
- `AGORA_APP_CERTIFICATE`: Your Agora App Certificate
- `PORT`: Server port (default: 3001)
- `RECORDING_VENDOR`: Cloud storage vendor (1 for AWS S3)
- `RECORDING_REGION`: Cloud storage region

## API Endpoints

### Start Recording
```http
POST /api/recording/start
Content-Type: application/json

{
  "channelName": "classroom123",
  "uid": "999"
}
```

### Stop Recording
```http
POST /api/recording/stop
Content-Type: application/json

{
  "channelName": "classroom123"
}
```

### Get Recording Status
```http
GET /api/recording/status/:channelName
```

### List All Recording Sessions
```http
GET /api/recording/sessions
```

### Health Check
```http
GET /health
```

## Features

- Start/Stop recording functionality
- Recording session management
- Error handling and validation
- CORS enabled for frontend integration
- Environment-based configuration
- Health check endpoint
- Demo mode (simulated API calls) - configure with real Agora credentials for production

## Integration Notes

The server is configured to work with the frontend on `localhost:5173`. The recording functionality includes:

1. **Composite Recording**: Records all participants in a single video file
2. **Cloud Storage**: Configurable storage options (AWS S3, etc.)
3. **Session Management**: Tracks active recording sessions
4. **Error Handling**: Comprehensive error responses

## Production Setup

For production deployment:

1. Configure real cloud storage credentials
2. Uncomment the actual Agora API calls in the code
3. Set up proper database instead of in-memory storage
4. Configure SSL/HTTPS
5. Set up monitoring and logging