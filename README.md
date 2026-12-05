# AI Resume Builder

A modern, free, and privacy-focused resume builder powered by AI. Simply chat with the AI assistant to create your professional resume - no signup, no login, completely free.

## Features

- 🤖 **AI-Powered Chat Interface** - Build your resume through natural conversation
- 📄 **Real-time Preview** - See your resume update instantly as you chat
- 📥 **PDF Export** - Download your resume as a professional PDF
- 🎨 **Beautiful UI** - Clean, modern design with dark mode support
- 🔒 **Privacy First** - No data stored on servers, everything stays in your browser
- 💰 **Completely Free** - No signup, no login, no hidden costs
- 🚀 **Production Ready** - Deploy anywhere (Vercel, Netlify, Docker)

## Tech Stack

- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS v4
- **UI Components**: Radix UI + Custom Components
- **State Management**: Zustand with persistence
- **AI**: NVIDIA Nemotron 3 Ultra (free tier available)
- **PDF Generation**: pdf-lib

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone <your-repo-url>
cd resume-builder
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp .env.example .env.local
```

4. Add your NVIDIA API key to `.env.local`:
```env
NVIDIA_API_KEY=your_api_key_here
```

Get your free API key from [NVIDIA Build](https://build.nvidia.com/)

> `.env.local` overrides `.env`. If you keep the key in `.env`, make sure `.env.local` does not contain an empty `NVIDIA_API_KEY=` line. Restart the dev server after changing environment variables.

5. Run the development server:
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Usage

1. **Start Chatting** - Type naturally about your background, experience, skills
2. **Watch It Build** - Your resume updates in real-time on the right panel
3. **Download PDF** - Click "Download PDF" when you're satisfied

### Example Conversation Starters

- "My name is John Doe and I'm a Software Engineer"
- "I have 5 years of experience in React and Node.js"
- "I worked at Google as a Senior Developer from 2020-2023"
- "I have a Master's degree in Computer Science from Stanford"
- "My skills include TypeScript, Python, AWS, and Docker"

## Deployment

### Vercel (Recommended)

1. Push your code to GitHub
2. Import the repository in Vercel
3. Add `NVIDIA_API_KEY` in Environment Variables
4. Deploy!

### Docker

```bash
docker build -t resume-builder .
docker run -p 3000:3000 -e NVIDIA_API_KEY=your_key resume-builder
```

### Other Platforms

The app works on any platform that supports Node.js:
- Netlify
- Railway
- Render
- AWS Amplify
- Self-hosted VPS

## Project Structure

```
src/
├── app/
│   ├── api/
│   │   ├── chat/route.ts          # Chat API endpoint
│   │   └── pdf/generate/route.ts  # PDF generation endpoint
│   ├── globals.css                # Global styles
│   ├── layout.tsx                 # Root layout
│   └── page.tsx                   # Main page
├── components/
│   ├── resume/
│   │   ├── ChatInterface.tsx      # Chat UI component
│   │   ├── ResumePreview.tsx      # Resume preview component
│   │   └── ResumeBuilder.tsx      # Main builder component
│   └── ui/                        # Reusable UI components
├── hooks/
│   └── use-toast.ts               # Toast notifications
├── lib/
│   ├── ai-service.ts              # AI integration
│   ├── store.ts                   # Zustand store
│   └── utils.ts                   # Utility functions
└── types/
    └── resume.ts                  # TypeScript types
```

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `NVIDIA_API_KEY` | Yes | Your NVIDIA API key from build.nvidia.com |
| `NVIDIA_MODEL` | No | Model to use (default: nvidia/nemotron-3-ultra-550b-a55b) |

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## License

MIT License - feel free to use this for personal or commercial projects.

## Acknowledgments

- [NVIDIA Nemotron](https://build.nvidia.com/) for the free AI model
- [Radix UI](https://www.radix-ui.com/) for accessible components
- [Tailwind CSS](https://tailwindcss.com/) for styling
- [pdf-lib](https://pdf-lib.js.org/) for PDF generation