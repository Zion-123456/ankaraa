# Ankaraa

**Sell Fabrics. Not Updates.**

Ankaraa is an AI-powered Catalogue Operating System for fashion retailers. Turn today's physical stock into a beautiful live online catalogue in under two minutes.

## 🚀 Features

- **AI-Powered Processing**: Automatic background removal, image enhancement, color detection, and title generation
- **Quick Capture**: Continuous camera capture and batch upload for rapid product cataloguing
- **Smart Collections**: Automatic collection organization based on patterns, colors, and categories
- **Live Shop**: Beautiful, mobile-first storefront for customers
- **One-Tap Publishing**: Share your catalogue across multiple platforms
- **Mobile-First PWA**: Installable, offline-capable progressive web app
- **Premium UX**: Elegant, minimal interface inspired by Linear and Notion

## 📋 Prerequisites

- Node.js 18+ 
- npm or yarn
- Supabase account (for database, auth, and storage)
- Cloudinary account (for image management)

## 🛠️ Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Components**: Custom shadcn/ui-inspired components
- **Animations**: Framer Motion
- **State Management**: React Hooks
- **Backend**: Supabase (Auth, Database, Storage)
- **Image CDN**: Cloudinary
- **Forms**: React Hook Form + Zod
- **Data Fetching**: TanStack Query

## 📦 Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/Zion-123456/ankaraa.git
   cd Ankaraa
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   
   Create a `.env.local` file in the root directory:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
   CLOUDINARY_API_KEY=your_cloudinary_api_key
   CLOUDINARY_API_SECRET=your_cloudinary_api_secret
   ```

4. **Set up Supabase**
   
   - Create a new project at [supabase.com](https://supabase.com)
   - Go to Project Settings > API to get your URL and anon key
   - Run the following SQL in your Supabase SQL editor:
   
   ```sql
   -- Enable necessary extensions
   create extension if not exists "uuid-ossp";
   
   -- Create sellers table
   create table sellers (
     id uuid primary key default uuid_generate_v4(),
     name text not null,
     email text unique not null,
     phone text,
     store_name text,
     store_slug text unique not null,
     whatsapp_number text,
     created_at timestamp with time zone default timezone('utc'::text, now())
   );
   
   -- Create collections table
   create table collections (
     id uuid primary key default uuid_generate_v4(),
     name text not null,
     description text,
     product_ids uuid[] default array[]::uuid[],
     created_at timestamp with time zone default timezone('utc'::text, now()),
     seller_id uuid references sellers(id) on delete cascade
   );
   
   -- Create products table
   create table products (
     id uuid primary key default uuid_generate_v4(),
     title text not null,
     description text,
     price numeric not null,
     images text[] not null,
     status text check (status in ('available', 'reserved', 'sold')) default 'available',
     collections text[] default array[]::text[],
     colors text[] default array[]::text[],
     created_at timestamp with time zone default timezone('utc'::text, now()),
     updated_at timestamp with time zone default timezone('utc'::text, now()),
     seller_id uuid references sellers(id) on delete cascade
   );
   
   -- Create indexes for better performance
   create index idx_products_seller_id on products(seller_id);
   create index idx_products_status on products(status);
   create index idx_collections_seller_id on collections(seller_id);
   create index idx_sellers_store_slug on sellers(store_slug);
   ```

5. **Set up Cloudinary**
   
   - Create an account at [cloudinary.com](https://cloudinary.com)
   - Go to Dashboard > Account Details to get your cloud name
   - Go to Security > API Keys to get your API key and secret
   - Create a folder named `ankaraa/products` in your Media Library

6. **Run the development server**
   ```bash
   npm run dev
   ```

7. **Open your browser**
   
   Navigate to [http://localhost:3000](http://localhost:3000)

## 📱 PWA Installation

Ankaraa is a Progressive Web App and can be installed on your device:

1. Open the app in Chrome or Safari on your mobile device
2. Tap the "Share" or "Menu" button
3. Select "Add to Home Screen" or "Install App"
4. The app will be installed like a native app

## 🏗️ Project Structure

```
Ankaraa/
├── public/
│   ├── manifest.json          # PWA manifest
│   ├── sw.js                   # Service worker
│   └── icon-*.png              # App icons
├── src/
│   ├── app/
│   │   ├── capture/            # Camera/upload screen
│   │   ├── collections/        # Collections management
│   │   ├── processing/         # AI processing screen
│   │   ├── profile/            # User profile
│   │   ├── publish/            # Publishing flow
│   │   ├── review/             # Product review
│   │   ├── shop/               # Live shop storefront
│   │   ├── globals.css         # Global styles
│   │   ├── layout.tsx          # Root layout
│   │   └── page.tsx            # Home screen
│   ├── components/
│   │   ├── ui/                 # Reusable UI components
│   │   ├── empty-state.tsx     # Empty state component
│   │   ├── header.tsx          # Page header
│   │   ├── loading-spinner.tsx # Loading indicator
│   │   └── navigation.tsx      # Bottom navigation
│   ├── lib/
│   │   ├── cloudinary.ts       # Cloudinary config
│   │   ├── seed-data.ts        # Demo data
│   │   ├── supabase.ts         # Supabase client
│   │   └── utils.ts            # Utility functions
│   ├── services/
│   │   └── ai-service.ts       # AI processing service
│   └── types/
│       └── index.ts            # TypeScript types
├── .env.local.example          # Environment variables template
├── next.config.js              # Next.js configuration
├── package.json                # Dependencies
├── tailwind.config.ts          # Tailwind configuration
└── tsconfig.json               # TypeScript configuration
```

## 🎨 Design Principles

- **Minimal**: Remove unnecessary clicks and typing
- **AI-First**: Use AI to make decisions whenever possible
- **Mobile-First**: Optimized for touch and mobile usage
- **Premium**: Elegant typography, smooth animations, soft shadows
- **Accessible**: Large touch targets, excellent whitespace
- **Fast**: Optimized performance and loading times

## 🔒 Security

- Environment variables for sensitive data
- Supabase Row Level Security (RLS) policies recommended
- Secure image upload with Cloudinary
- Input validation with Zod

## 🚀 Deployment

### Vercel (Recommended)

1. Push your code to GitHub
2. Import your repository in Vercel
3. Add environment variables in Vercel dashboard
4. Deploy

### Other Platforms

The app can be deployed to any platform that supports Next.js:
- Netlify
- AWS Amplify
- Railway
- Digital Ocean App Platform

## 📊 Future Enhancements

- [ ] Real authentication flow with Supabase Auth
- [ ] Actual AI integration for image processing
- [ ] Multi-platform publishing (Instagram, Facebook, WhatsApp)
- [ ] Payment integrations
- [ ] POS integrations
- [ ] Analytics dashboard
- [ ] Push notifications
- [ ] Video-to-catalogue ingestion
- [ ] Advanced duplicate detection

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is proprietary software. All rights reserved.

## 🆘 Support

For support, email support@ankaraa.app or join our community channel.

## 🙏 Acknowledgments

- Design inspiration from Linear and Notion
- Built with modern web technologies
- Icons from Lucide React
