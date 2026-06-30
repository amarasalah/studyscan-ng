import { Injectable } from '@angular/core';
import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import {
  getFirestore,
  collection,
  addDoc,
  getDocs,
  deleteDoc,
  doc,
  updateDoc,
  Firestore,
} from 'firebase/firestore';
import { environment } from '../../environments/environment';
import { AnalysisResult } from '../models/analysis-result';

@Injectable({ providedIn: 'root' })
export class FirebaseService {
  private app: FirebaseApp;
  private db: Firestore;
  private readonly COLLECTION = 'analyses';

  constructor() {
    this.app =
      getApps().length === 0 ? initializeApp(environment.firebase) : getApps()[0];
    this.db = getFirestore(this.app);
  }

  async getAll(): Promise<AnalysisResult[]> {
    const snapshot = await getDocs(collection(this.db, this.COLLECTION));
    return snapshot.docs
      .map((d) => ({ ...(d.data() as AnalysisResult), id: d.id }))
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  }

  async add(result: AnalysisResult): Promise<string> {
    const docRef = await addDoc(collection(this.db, this.COLLECTION), result);
    return docRef.id;
  }

  async remove(id: string): Promise<void> {
    await deleteDoc(doc(this.db, this.COLLECTION, id));
  }

  async setVideoUrl(id: string, videoUrl: string): Promise<void> {
    await updateDoc(doc(this.db, this.COLLECTION, id), { videoUrl });
  }
}
