# Agora Classroom - Interactive Learning Platform

A modern, feature-rich classroom application built with React, TypeScript, Vite, and Agora RTC SDK. This application enables teachers to host interactive sessions with multiple students, featuring video, audio, screen sharing, and composite recording capabilities.

## 🚀 Features

### For Teachers
- **Host Classroom Sessions**: Create and manage classroom sessions with full control
- **Screen Sharing**: Share your screen for presentations and demonstrations
- **Composite Recording**: Record entire classroom sessions in MP4 format
- **Student Management**: Monitor and manage student participation
- **Real-time Communication**: HD video and audio with students

### For Students  
- **Interactive Learning**: Join classroom sessions with video and audio participation
- **View Presentations**: Watch teacher's screen share and presentations
- **Real-time Interaction**: Communicate with teacher and peers
- **Multi-device Support**: Access from desktop or mobile devices

### Technical Features
- **HD Video & Audio**: Crystal clear communication powered by Agora RTC

## Environment Configuration

This project uses a unified `.env` file in the root directory that serves both the frontend and backend applications. 

### Environment Variables

The following environment variables are required:

**Agora Configuration:**
- `VITE_AGORA_APP_ID` - Agora App ID for frontend (Vite prefix required)
- `AGORA_APP_ID` - Agora App ID for backend
- `AGORA_APP_CERTIFICATE` - Agora App Certificate for backend authentication
- `AGORA_AUTHORIZATION` - Base64 encoded authorization for Agora API
- `AGORA_TOKEN` - Agora temporary token for both frontend and backend
- `VITE_AGORA_CHANNEL` - Default channel name for frontend
- `VITE_AGORA_APP_TOKEN` - Agora token for frontend (Vite prefix required)

**Server Configuration:**
- `PORT` - Backend server port (default: 3001)
- `HTTPS_PORT` - HTTPS server port (default: 3002)
- `NODE_ENV` - Node environment (development/production)

**Recording Configuration:**
- `RECORDING_VENDOR` - Cloud storage vendor (1 for AWS S3)
- `RECORDING_REGION` - Recording region (0 for US East)
- `RECORDING_BUCKET` - S3 bucket name for storing recordings
- `RECORDING_ACCESS_KEY` - AWS S3 access key
- `RECORDING_SECRET_KEY` - AWS S3 secret key
- `AWS_REGION` - AWS region (e.g., us-east-1)

### Setup Instructions

1. Copy the example environment file and configure your credentials:
   ```bash
   cp .env.example .env
   ```

2. Update the `.env` file with your actual Agora and AWS credentials.

3. The backend automatically loads the `.env` file from the root directory.

4. The frontend (Vite) automatically loads environment variables with the `VITE_` prefix.
- **Real-time Screen Sharing**: Low-latency screen sharing capabilities
- **Composite Recording**: Professional recording in MP4 format for future reference
- **Responsive Design**: Modern UI with Tailwind CSS v4
- **TypeScript Support**: Full type safety and development experience
- **Cross-platform**: Works on Windows, macOS, and Linux

## 🛠️ Technology Stack

- **Frontend**: React 18, TypeScript, Vite
- **Styling**: Tailwind CSS v4
- **Real-time Communication**: Agora RTC SDK NG
- **Build Tool**: Vite
- **Package Manager**: npm

## 📋 Prerequisites

- Node.js 16.x or higher
- npm 7.x or higher
- Agora.io account and credentials

## 🔧 Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd agora-classroom
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   Create a `.env` file in the root directory:
   ```env
   # Agora Configuration
   VITE_AGORA_APP_ID=your_agora_app_id_here
   VITE_AGORA_APP_TOKEN=your_agora_app_token_here
   VITE_AGORA_CHANNEL=classroom_channel

   # Recording Configuration
   VITE_AGORA_RECORDING_ENABLED=true
   ```

4. **Start the development server**
   ```bash
   npm run dev
   ```

5. **Open your browser** and navigate to `http://localhost:5173`

## 🔑 Getting Agora Credentials

1. **Create an Agora Account**
   - Visit [Agora.io](https://www.agora.io/)
   - Sign up for a free account

2. **Create a New Project**
   - Go to the Agora Console
   - Create a new project
   - Copy the App ID

3. **Generate Token** (for production)
   - Use Agora's token generator or implement server-side token generation
   - For testing, you can use a temporary token from the console

## 🎯 Usage

### Joining as a Teacher
1. Open the application
2. Click "Join as Teacher"
3. Click "Join Classroom" to enter the session
4. Use the control panel to:
   - Turn on/off video and audio
   - Share your screen
   - Start/stop recording
   - Manage the session

### Joining as a Student
1. Open the application
2. Click "Join as Student"
3. Click "Join Classroom" to enter the session
4. Use the control panel to:
   - Turn on/off your video and audio
   - Participate in the classroom

### Recording Sessions
Teachers can start composite recording which will:
- Record all video streams in a single MP4 file
- Include audio from all participants
- Provide a professional layout for playback

> **Note**: Recording functionality requires backend implementation of Agora Cloud Recording API. The current implementation shows the UI controls and state management.

## 🏗️ Project Structure

```
src/
├── components/
│   ├── classroom/
│   │   └── Classroom.tsx          # Main classroom component
│   ├── controls/
│   │   └── ClassroomControls.tsx  # Control panel with buttons
│   └── video/
│       └── VideoPlayer.tsx        # Video player component
├── hooks/
│   └── useAgoraRTC.ts            # Agora RTC management hook
├── types/
│   └── agora.ts                  # TypeScript type definitions
├── App.tsx                       # Main application component
├── main.tsx                      # Application entry point
└── index.css                     # Global styles with Tailwind
```

## 🔧 Available Scripts

- **`npm run dev`** - Start development server
- **`npm run build`** - Build for production
- **`npm run preview`** - Preview production build
- **`npm run lint`** - Run ESLint

## 🌐 Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `VITE_AGORA_APP_ID` | Your Agora App ID | ✅ Yes |
| `VITE_AGORA_APP_TOKEN` | Your Agora App Token | ✅ Yes |
| `VITE_AGORA_CHANNEL` | Channel name for the classroom | ✅ Yes |
| `VITE_AGORA_RECORDING_ENABLED` | Enable recording features | ❌ No |

## 🎨 Customization

### Styling
The application uses Tailwind CSS v4 for styling. You can customize:
- Colors in `tailwind.config.js`
- Component styles in `src/index.css`
- Layout and spacing in individual components

### Features
- Modify classroom layout in `Classroom.tsx`
- Add new controls in `ClassroomControls.tsx`
- Extend Agora functionality in `useAgoraRTC.ts`

## 🔍 Troubleshooting

### Common Issues

1. **"Configuration Required" Warning**
   - Ensure your `.env` file is properly configured
   - Verify your Agora App ID is correct

2. **Video/Audio Not Working**
   - Check browser permissions for camera and microphone
   - Ensure HTTPS in production (required for WebRTC)

3. **Can't Join Channel**
   - Verify your Agora App Token is valid
   - Check network connectivity
   - Ensure the channel name is consistent

4. **Screen Sharing Not Working**
   - Modern browsers require HTTPS for screen sharing
   - Check browser compatibility and permissions

### Development Issues

1. **TypeScript Errors**
   - Run `npm run build` to check for type errors
   - Ensure all dependencies are installed

2. **Tailwind CSS Not Working**
   - Verify Tailwind is properly configured in `vite.config.ts`
   - Check that CSS imports are correct

## 📚 Documentation References

- [Agora RTC SDK Documentation](https://docs.agora.io/en/video-calling/overview/product-overview)
- [Agora Cloud Recording API](https://docs.agora.io/en/cloud-recording/develop/composite-mode)
- [React Documentation](https://react.dev/)
- [Vite Documentation](https://vitejs.dev/)
- [Tailwind CSS Documentation](https://tailwindcss.com/)

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

If you encounter any issues or have questions:
1. Check the troubleshooting section above
2. Review the Agora documentation
3. Create an issue in the repository
4. Contact the development team

---

**Note**: This application requires valid Agora credentials to function. Make sure to obtain your App ID and tokens from the Agora Console before running the application.
