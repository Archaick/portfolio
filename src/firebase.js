// Firebase for the visit counter. This web config is public by design; what protects the data
// is firestore.rules (anyone may add a visit, only Saeed can read them).
import { initializeApp, getApps } from 'firebase/app'

const config = {
  apiKey: 'AIzaSyDqOtqKfPtvEdimn9mLIP8HonnM-2V1JLg',
  authDomain: 'saeed-hareez.firebaseapp.com',
  projectId: 'saeed-hareez',
  appId: '1:1007439218176:web:2550eaac1efaef3d957ae5',
}

export const app = getApps()[0] ?? initializeApp(config)
