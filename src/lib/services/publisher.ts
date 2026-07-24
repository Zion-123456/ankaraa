import { CollectionRecord, ProductRecord } from '@/lib/storage/indexeddb';

export interface PublishResult {
  success: boolean;
  shopUrl?: string;
  whatsappMessage?: string;
  steps: PublishStep[];
  error?: string;
}

export interface PublishStep {
  id: string;
  name: string;
  status: 'pending' | 'processing' | 'completed' | 'error';
  progress: number;
  error?: string;
}

export interface PublishCollectionPayload {
  collectionName: string;
  productIds: string[];
  sellerId: string;
}

export class Publisher {
  private shopBaseUrl = 'ankaraa.app';

  async publishCollection(payload: PublishCollectionPayload): Promise<PublishResult> {
    const steps = this.initializeSteps();

    await this.runStep(steps, 0, 800);
    await this.runStep(steps, 1, 600);
    await this.runStep(steps, 2, 500);
    await this.runStep(steps, 3, 400);
    await this.runStep(steps, 4, 700);

    const shopUrl = `${this.shopBaseUrl}/${payload.sellerId}`;
    const whatsappMessage = this.generateWhatsAppMessage(payload);

    return {
      success: true,
      shopUrl,
      whatsappMessage,
      steps,
    };
  }

  private initializeSteps(): PublishStep[] {
    return [
      { id: '1', name: 'Generating Catalogue', status: 'pending', progress: 0 },
      { id: '2', name: 'Creating Product Pages', status: 'pending', progress: 0 },
      { id: '3', name: 'Preparing WhatsApp Message', status: 'pending', progress: 0 },
      { id: '4', name: 'Syncing to Meta', status: 'pending', progress: 0 },
      { id: '5', name: 'Going Live', status: 'pending', progress: 0 },
    ];
  }

  private async runStep(steps: PublishStep[], index: number, duration: number): Promise<void> {
    const step = steps[index];
    if (!step) return;
    step.status = 'processing';
    await this.simulateProgress(step, duration);
    step.status = 'completed';
    step.progress = 100;
  }

  private async simulateProgress(step: PublishStep, duration: number): Promise<void> {
    const interval = 60;
    const steps = Math.max(1, Math.floor(duration / interval));
    for (let i = 0; i < steps; i++) {
      await new Promise((resolve) => setTimeout(resolve, interval));
      step.progress = Math.min(100, Math.round(((i + 1) / steps) * 100));
    }
  }

  private generateWhatsAppMessage(payload: PublishCollectionPayload): string {
    return `🛍️ New Collection: ${payload.collectionName}\n\nOur latest products are now live! Tap the link below to browse and reserve your favorites.\n\n🛒 ${this.shopBaseUrl}/${payload.sellerId}\n\nReply RESERVE to claim a product, or tap the link to shop now.`;
  }
}