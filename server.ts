import express from 'express';
import cors from 'cors';
import { createServer as createViteServer } from 'vite';
import ytdl from '@distube/ytdl-core';
import ffmpeg from 'fluent-ffmpeg';
import ffmpegStatic from 'ffmpeg-static';
import axios from 'axios';
import { v4 as uuidv4 } from 'uuid';

function extractVideoId(url: string): string | null {
  const regex = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/;
  const match = url.match(regex);
  return match ? match[1] : null;
}
import path from 'path';
import fs from 'fs';
import os from 'os';

// Set ffmpeg path
if (ffmpegStatic) {
  ffmpeg.setFfmpegPath(ffmpegStatic);
}

// Check for cookies file
const COOKIES_TXT = path.join(process.cwd(), 'youtube.com_cookies.txt');
const COOKIES_JSON = path.join(process.cwd(), 'cookies.json');

let ytdlAgent: any = undefined;

// Auto-convert JSON cookies to Netscape format for yt-dlp if JSON exists
if (fs.existsSync(COOKIES_JSON)) {
  try {
    const cookiesArr = JSON.parse(fs.readFileSync(COOKIES_JSON, 'utf8'));
    ytdlAgent = ytdl.createAgent(cookiesArr);
    let out = "# Netscape HTTP Cookie File\n# http://curl.haxx.se/rfc/cookie_spec.html\n# This is a generated file! Do not edit.\n\n";
    for (const c of cookiesArr) {
      const domain = c.domain || '';
      const includeSubDomain = domain.startsWith('.') ? 'TRUE' : 'FALSE';
      const cPath = c.path || '/';
      const secure = c.secure ? 'TRUE' : 'FALSE';
      const expiry = c.expirationDate ? Math.floor(c.expirationDate) : 0;
      const name = c.name || '';
      const value = c.value || '';
      out += `${domain}\t${includeSubDomain}\t${cPath}\t${secure}\t${expiry}\t${name}\t${value}\n`;
    }
    fs.writeFileSync(COOKIES_TXT, out, 'utf8');
    console.log("Successfully converted cookies.json to youtube.com_cookies.txt");
  } catch (err) {
    console.error('Error generating cookies.txt:', err);
  }
}

function getYtDlpOptions(extra: object = {}) {
  const base: any = {
    noWarnings: true,
    noCheckCertificate: true,
    jsRuntimes: 'node',
    ...extra
  };

  if (ffmpegStatic) {
    base.ffmpegLocation = ffmpegStatic;
  }
  
  if (fs.existsSync(COOKIES_TXT)) {
    base.cookies = COOKIES_TXT;
  }
  
  return base;
}

async function startServer() {
  const app = express();
  const PORT: number | string = process.env.PORT || 3000;

  app.use(cors());
  app.use(express.json());

  const DB_FILE = path.join(process.cwd(), 'database.json');
  const DOWNLOAD_DIR = path.join(process.cwd(), 'downloads');
  
  if (!fs.existsSync(DOWNLOAD_DIR)) {
    fs.mkdirSync(DOWNLOAD_DIR);
  }

  if (!fs.existsSync(DB_FILE) || fs.readFileSync(DB_FILE, 'utf-8') === '{}') {
    const defaultData = {
      config: {
        logo: { url: '', text: 'Movlov' },
        hero: {
          badge: 'Featured',
          title: 'MODERN\nLIFESTYLE',
          subtitle: 'Premium AI-powered media tools and minimalist tech essentials engineered for the modern creator.',
          images: [
            'https://images.unsplash.com/photo-1491472253230-a044054ca35f?q=80&w=2000&auto=format&fit=crop',
            'https://images.unsplash.com/photo-1541560052-5e137f229371?q=80&w=2000&auto=format&fit=crop',
            'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?q=80&w=2000&auto=format&fit=crop'
          ]
        },
        footer: {
          copyright: '© 2026 Movlov. All rights reserved.',
          version: 'Global Network • V1.0.4',
          youtubeLink: 'https://youtube.com/@Movlov',
          instagramLink: 'https://instagram.com/LuminaStore',
          contact: 'hello@movlov.xyz'
        },
        categories: ['All', 'Audio', 'Workspace', 'Wearables', 'Photography'],
        videoCategories: ['All', 'Reviews', 'Showcase', 'Tutorials'],
        aboutUs: {
          title: 'Our Core Values',
          subtitle: 'The principles that guide everything we do and every decision we make.',
          items: [
            { icon: 'Shield', title: 'Security First', desc: 'We prioritize the safety of your assets with military-grade encryption and industry-leading security protocols.' },
            { icon: 'Users', title: 'User-Centric', desc: 'Built with our community in mind, we constantly evolve based on user feedback and needs.' },
            { icon: 'Target', title: 'Innovation', desc: 'Pushing boundaries with cutting-edge technology and features that define the future of crypto trading.' },
            { icon: 'Zap', title: 'Performance', desc: 'Lightning-fast execution and real-time data to give you the competitive edge you need.' },
            { icon: 'Globe', title: 'Global Reach', desc: 'Serving traders worldwide with 24/7 support and access to international markets.' },
            { icon: 'Award', title: 'Transparency', desc: 'Clear pricing, honest communication, and complete transparency in everything we do.' }
          ]
        },
        adminPasskey: 'lumina2026'
      },
      products: [
        {
          id: 'p-1',
          name: 'Acoustic Noise-Cancelling Headphones',
          description: 'Immerse yourself in high-fidelity audio with industry-leading noise cancellation.',
          price: 349.99,
          category: 'Audio',
          imageUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&q=80&w=1000',
          images: [
            'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&q=80&w=1000',
            'https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?auto=format&fit=crop&q=80&w=1000'
          ],
          specs: { 'Battery Life': 'Up to 30 hours', 'Connectivity': 'Bluetooth 5.2', 'Driver Size': '40mm' },
          inStock: true,
          rating: 4.8,
          tags: ['premium', 'wireless', 'noise-cancelling'],
          isHotSale: true,
          colors: ['#000000', '#ffffff', '#silver']
        },
        {
          id: 'p-2',
          name: 'Mechanical Keyboard Pro',
          description: 'Precision-engineered mechanical keyboard with hot-swappable switches.',
          price: 159.00,
          category: 'Workspace',
          imageUrl: 'https://images.unsplash.com/photo-1595225476474-87563907a212?auto=format&fit=crop&q=80&w=1000',
          images: [
            'https://images.unsplash.com/photo-1595225476474-87563907a212?auto=format&fit=crop&q=80&w=1000',
            'https://images.unsplash.com/photo-1618384887929-16ec33fab9ef?auto=format&fit=crop&q=80&w=1000'
          ],
          specs: { 'Switches': 'Tactile Brown', 'Connectivity': 'Wired / Wireless' },
          inStock: true,
          rating: 4.9,
          tags: ['mechanical', 'rgb', 'custom'],
          isHotSale: false,
          colors: ['#ffffff', '#222222', '#ff5555']
        }
      ],
      videos: [
        {
          id: 'v-1',
          title: 'The Ultimate Minimal Desk Setup 2026',
          author: 'Lumina Studio',
          duration: '8 mins',
          date: 'Oct 14, 2026',
          youtubeUrl: 'https://youtube.com',
          thumbnailUrl: 'https://images.unsplash.com/photo-1593640408182-31c70c8268f5?auto=format&fit=crop&w=1200&q=80',
          category: 'Showcase'
        },
        {
          id: 'v-2',
          title: 'Mechanical Keyboard Pro review vs Custom Builds',
          author: 'Tech Review Weekly',
          duration: '12 mins',
          date: 'Nov 2, 2026',
          youtubeUrl: 'https://youtube.com',
          thumbnailUrl: 'https://images.unsplash.com/photo-1595225476474-87563907a212?auto=format&fit=crop&w=1200&q=80',
          category: 'Reviews'
        }
      ]
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(defaultData, null, 2), 'utf-8');
  }

  app.get('/api/app-data', (req, res) => {
    try {
      const data = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
      res.json(data);
    } catch(e) {
      res.status(500).json({error: 'Failed to read data'});
    }
  });

  app.post('/api/app-data', (req, res) => {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(req.body, null, 2), 'utf-8');
      res.json({success: true});
    } catch(e) {
      res.status(500).json({error: 'Failed to save data'});
    }
  });

  const downloadCache = new Map<string, { path?: string, directUrl?: string, title: string, format: string }>();

  app.get('/api/info', async (req, res: any) => {
    try {
      const { url } = req.query;
      if (!url || typeof url !== 'string') {
        return res.status(400).json({ error: 'Invalid URL' });
      }

      const options = ytdlAgent ? { agent: ytdlAgent } : {};
      const info = await ytdl.getBasicInfo(url, options);

      const title = info.videoDetails.title;
      const lengthSeconds = parseInt(info.videoDetails.lengthSeconds, 10);

      // max 10 minutes (600 seconds)
      if (lengthSeconds > 600) {
        return res.status(400).json({ error: 'Video is too long. Limit is 10 minutes.' });
      }

      res.json({ title, duration: lengthSeconds });
    } catch (error: any) {
      console.error('Info Error:', error.message || error);
      
      const errMsg = error.message || '';
      if (errMsg.includes('Sign in to confirm')) {
        return res.status(400).json({ error: 'YouTube Anti-Bot triggered. This video requires authentication cookies. Please configure cookies.json.' });
      }
      
      res.status(500).json({ error: error.message || 'Failed to get video info' });
    }
  });

  app.post('/api/convert/mp3', async (req, res: any) => {
    try {
      const { url } = req.body;
      if (!url) return res.status(400).json({ error: 'URL is required' });

      const videoId = extractVideoId(url);
      if (!videoId) return res.status(400).json({ error: 'Invalid YouTube URL' });

      const options = {
        method: 'GET',
        url: 'https://youtube-mp36.p.rapidapi.com/dl',
        params: { id: videoId },
        headers: {
          'x-rapidapi-key': '42953bae55mshf0506c24c14223cp19cab8jsnaf8b8c231b43',
          'x-rapidapi-host': 'youtube-mp36.p.rapidapi.com'
        }
      };

      const response = await axios.request(options);
      if (response.data.status === 'fail') {
        throw new Error(response.data.msg || 'RapidAPI conversion failed');
      }

      const id = uuidv4();
      downloadCache.set(id, { 
        directUrl: response.data.link, 
        title: response.data.title || 'audio', 
        format: 'mp3' 
      });

      res.json({ downloadId: id, title: response.data.title });
    } catch (error: any) {
      console.error('MP3 Convert Error:', error.response?.data || error.message);
      res.status(500).json({ error: error.response?.data?.message || error.message || 'MP3 conversion failed' });
    }
  });

  app.post('/api/convert/mp4', async (req, res: any) => {
    try {
      const { url } = req.body;
      if (!url) return res.status(400).json({ error: 'URL is required' });

      const videoId = extractVideoId(url);
      if (!videoId) return res.status(400).json({ error: 'Invalid YouTube URL' });

      const options = {
        method: 'GET',
        url: 'https://youtube-mp41.p.rapidapi.com/dl',
        params: { id: videoId },
        headers: {
          'x-rapidapi-key': '6728651f0emsh3a345b78179eb5bp19ab1ejsnd65f5c4fb50e',
          'x-rapidapi-host': 'youtube-mp41.p.rapidapi.com'
        }
      };

      const response = await axios.request(options);
      if (response.data.status === 'fail') {
        throw new Error(response.data.msg || 'RapidAPI conversion failed');
      }

      const id = uuidv4();
      downloadCache.set(id, { 
        directUrl: response.data.link, 
        title: response.data.title || 'video', 
        format: 'mp4' 
      });

      res.json({ downloadId: id, title: response.data.title });
    } catch (error: any) {
      console.error('MP4 Convert Error:', error.response?.data || error.message);
      res.status(500).json({ error: error.response?.data?.message || error.message || 'MP4 conversion failed' });
    }
  });

  app.post('/api/convert', async (req, res: any) => {
    try {
      const { url, format } = req.body;
      if (!url || typeof url !== 'string') {
        return res.status(400).json({ error: 'Invalid URL' });
      }

      const videoId = extractVideoId(url);
      if (!videoId) return res.status(400).json({ error: 'Invalid YouTube URL' });

      let options;
      if (format === 'mp3') {
        options = {
          method: 'GET',
          url: 'https://youtube-mp36.p.rapidapi.com/dl',
          params: { id: videoId },
          headers: {
            'x-rapidapi-key': '42953bae55mshf0506c24c14223cp19cab8jsnaf8b8c231b43',
            'x-rapidapi-host': 'youtube-mp36.p.rapidapi.com'
          }
        };
      } else if (format === 'mp4') {
        options = {
          method: 'GET',
          url: 'https://youtube-mp41.p.rapidapi.com/dl',
          params: { id: videoId },
          headers: {
            'x-rapidapi-key': '6728651f0emsh3a345b78179eb5bp19ab1ejsnd65f5c4fb50e',
            'x-rapidapi-host': 'youtube-mp41.p.rapidapi.com'
          }
        };
      } else {
        return res.status(400).json({ error: 'Unsupported format. Use mp3 or mp4.' });
      }

      const response = await axios.request(options as any);
      if (response.data.status === 'fail' || !response.data.link) {
        throw new Error(response.data.msg || 'RapidAPI conversion failed');
      }

      const id = uuidv4();
      downloadCache.set(id, { 
        directUrl: response.data.link, 
        title: response.data.title || 'download', 
        format: format as 'mp3' | 'mp4' 
      });

      return res.json({ downloadId: id, title: response.data.title });
    } catch (error: any) {
      console.error('Convert Error:', error.message || error);
      res.status(500).json({ error: error.message || 'Conversion failed' });
    }
  });

  app.get('/api/download/:id', (req, res: any) => {
    const { id } = req.params;
    const fileInfo = downloadCache.get(id);

    if (!fileInfo) {
      return res.status(404).json({ error: 'File not found or expired' });
    }

    if (fileInfo.directUrl) {
      return res.redirect(fileInfo.directUrl);
    }

    const { path: filePath, title, format } = fileInfo;
    const safeTitle = title.replace(/[^a-zA-Z0-9.\- ]/g, "").trim() || "download";
    const filename = `${safeTitle} - movluv._.${format}`;

    res.download(filePath, filename, (err) => {
      // Cleanup after download
      if (err) {
        console.error('Download error:', err);
      }
      try {
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
        // removing cache
        downloadCache.delete(id);
      } catch (cleanupErr) {
        console.error('Failed to cleanup file:', cleanupErr);
      }
    });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(process.cwd(), 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.join(process.cwd(), 'dist', 'index.html'));
    });
  }

  app.listen(Number(PORT), '0.0.0.0', () => {
    console.log(`Server is running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
  });
}

startServer();
