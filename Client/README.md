# Network Monitoring Tool

A comprehensive React frontend for network monitoring and analysis built with Next.js, TypeScript, and shadcn/ui.

## Features

### Authentication & Authorization
- Role-based authentication (Admin/User)
- Protected routes with automatic redirects
- JWT token management with localStorage
- Login/Register forms with validation

### User Dashboard
- Network status overview cards with sparklines
- Real-time latency charts using Recharts
- Uptime donut charts showing availability
- Recent activity logs with filtering and search
- Responsive design for mobile and desktop

### Admin Dashboard
- All user features plus admin-specific functionality
- Quick action cards for node management
- Settings overview with current configuration
- Enhanced statistics and system metrics
- Performance monitoring with detailed charts

### Node Management (Admin Only)
- Complete CRUD operations for network nodes
- IP address validation (IPv4/IPv6)
- Real-time status monitoring
- Bulk operations and filtering
- Confirmation dialogs for safe operations

### System Settings (Admin Only)
- Configurable ping intervals (5-300 seconds)
- Retry count settings (0-10 attempts)
- Email notification setup
- Form validation with real-time feedback
- Configuration change tracking

### Logs & Monitoring
- Comprehensive activity logging
- Advanced filtering by date, status, and node
- CSV export functionality
- Pagination for large datasets
- Real-time status updates

## Tech Stack

- **Framework**: Next.js 14 with App Router
- **Language**: TypeScript
- **Styling**: Tailwind CSS v4
- **UI Components**: shadcn/ui
- **Charts**: Recharts
- **Icons**: Lucide React
- **State Management**: React Context + useState
- **Form Handling**: Native React with validation
- **HTTP Client**: Fetch API with mock data support

## Getting Started

### Prerequisites
- Node.js 18+ 
- npm or yarn

### Installation

1. Clone the repository
\`\`\`bash
git clone <repository-url>
cd network-monitoring-tool
\`\`\`

2. Install dependencies
\`\`\`bash
npm install
\`\`\`

3. Set up environment variables
\`\`\`bash
cp .env.example .env.local
\`\`\`

Edit `.env.local`:
\`\`\`env
NEXT_PUBLIC_API_BASE_URL=https://api.example.com
NEXT_PUBLIC_USE_MOCK=true
\`\`\`

4. Run the development server
\`\`\`bash
npm run dev
\`\`\`

5. Open [http://localhost:3000](http://localhost:3000) in your browser

## Environment Variables

- `NEXT_PUBLIC_API_BASE_URL`: Backend API base URL
- `NEXT_PUBLIC_USE_MOCK`: Enable mock data mode (true/false)

## Mock vs Live API

The application includes a comprehensive mock data system for immediate testing:

### Mock Mode (Default)
- Set `NEXT_PUBLIC_USE_MOCK=true`
- Uses static mock data for all API calls
- Perfect for development and testing
- No backend required

### Live API Mode
- Set `NEXT_PUBLIC_USE_MOCK=false`
- Connects to real backend API
- Requires backend server running
- See API documentation for endpoint details

## API Integration

### Authentication Endpoints
- `POST /auth/login` - User login
- `POST /auth/register` - User registration

### Node Management Endpoints
- `GET /nodes` - List all nodes
- `POST /nodes` - Create new node
- `PUT /nodes/:id` - Update node
- `DELETE /nodes/:id` - Delete node

### Monitoring Endpoints
- `GET /logs` - Fetch monitoring logs
- `GET /settings` - Get system settings
- `PUT /settings` - Update system settings

## Project Structure

\`\`\`
src/
├── app/                    # Next.js App Router pages
│   ├── (auth)/            # Authentication pages
│   ├── (dashboard)/       # Protected dashboard pages
│   └── layout.tsx         # Root layout
├── components/            # Reusable UI components
│   ├── ui/               # shadcn/ui components
│   ├── charts/           # Chart components
│   └── forms/            # Form components
├── lib/                  # Utilities and configurations
│   ├── api.ts           # API client with mock data
│   ├── auth-context.tsx # Authentication context
│   └── validators.ts    # Form validation utilities
└── hooks/               # Custom React hooks
\`\`\`

## Key Components

### Layout Components
- `TopNav` - Navigation header with user menu
- `Sidebar` - Collapsible navigation sidebar
- `AppLayout` - Main application layout wrapper

### Dashboard Components
- `StatusCard` - Metric cards with sparklines
- `LatencyChart` - Network latency line chart
- `UptimeDonut` - Availability pie chart
- `LogsTable` - Activity logs with filtering

### Management Components
- `NodeTable` - Node management table
- `NodeForm` - Add/edit node modal form
- `DeleteConfirmationDialog` - Safe deletion confirmation

### Utility Components
- `ProtectedRoute` - Route protection wrapper
- `LoadingSpinner` - Loading state indicator

## Customization

### Adding New Chart Types
1. Create component in `components/charts/`
2. Use Recharts for consistency
3. Follow existing color scheme
4. Add responsive design

### Extending API Integration
1. Add new endpoints to `lib/api.ts`
2. Include mock data for development
3. Update TypeScript interfaces
4. Add error handling

### Theme Customization
- Colors defined in `app/globals.css`
- Uses CSS custom properties
- Supports light/dark modes
- Tailwind configuration in CSS

## Deployment

### Vercel (Recommended)
1. Connect repository to Vercel
2. Set environment variables in dashboard
3. Deploy automatically on push

### Other Platforms
1. Build the application: `npm run build`
2. Start production server: `npm start`
3. Configure environment variables
4. Set up reverse proxy if needed

## Contributing

1. Fork the repository
2. Create feature branch: `git checkout -b feature/new-feature`
3. Commit changes: `git commit -am 'Add new feature'`
4. Push to branch: `git push origin feature/new-feature`
5. Submit pull request

## License

This project is licensed under the MIT License.
