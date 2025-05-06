# ChoreApp

A mobile app for tracking and managing chores within shared spaces, built with Expo and Supabase.

## Features

- User authentication (sign up, login, forgot password)
- Create or join chorespaces
- Add and complete chores
- Real-time updates
- Clean and intuitive UI

## Prerequisites

- Node.js (v14 or later)
- npm or yarn
- Expo CLI
- Supabase account

## Setup

1. Clone the repository:
```bash
git clone <repository-url>
cd chore-app
```

2. Install dependencies:
```bash
npm install
```

3. Create a Supabase project and get your project URL and anon key.

4. Update the Supabase configuration in `src/context/AppContext.tsx`:
```typescript
const supabase = createClient(
  'YOUR_SUPABASE_URL',
  'YOUR_SUPABASE_ANON_KEY'
);
```

5. Start the development server:
```bash
npm start
```

6. Run on your preferred platform:
- iOS: `npm run ios`
- Android: `npm run android`
- Web: `npm run web`

## Database Schema

The app uses the following Supabase tables:

### `chorespaces`
- `id` (uuid)
- `created_by` (uuid)
- `invite_code` (text)

### `chorespaces_users`
- `chorespace_id` (uuid)
- `user_id` (uuid)

### `chores`
- `id` (uuid)
- `title` (text)
- `status` (text)
- `assigned_to` (uuid)
- `chorespace_id` (uuid)

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the LICENSE file for details. 