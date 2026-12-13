import axios from 'axios';

export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  withCredentials: true,   // envoie les cookies HttpOnly automatiquement
  headers: { 'Content-Type': 'application/json' },
});