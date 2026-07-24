import { AIProcessingResult, ProcessingStep } from '@/types';

export class AIService {
  private static instance: AIService;

  private constructor() {}

  static getInstance(): AIService {
    if (!AIService.instance) {
      AIService.instance = new AIService();
    }
    return AIService.instance;
  }

  async processImages(imageUrls: string[]): Promise<AIProcessingResult> {
    const steps: ProcessingStep[] = [
      { id: '1', name: 'Cleaning Images', status: 'pending', progress: 0 },
      { id: '2', name: 'Removing Backgrounds', status: 'pending', progress: 0 },
      { id: '3', name: 'Enhancing Photos', status: 'pending', progress: 0 },
      { id: '4', name: 'Detecting Colours', status: 'pending', progress: 0 },
      { id: '5', name: 'Generating Titles', status: 'pending', progress: 0 },
      { id: '6', name: 'Finding Duplicates', status: 'pending', progress: 0 },
      { id: '7', name: 'Building Collections', status: 'pending', progress: 0 },
    ];

    // Simulate AI processing with delays
    for (let i = 0; i < steps.length; i++) {
      steps[i].status = 'processing';
      await this.simulateProgress(steps[i], 100);
      steps[i].status = 'completed';
      steps[i].progress = 100;
    }

    // Generate mock results
    const products = imageUrls.map((url, index) => ({
      id: `product-${Date.now()}-${index}`,
      title: `Beautiful Ankara Fabric ${index + 1}`,
      description: 'Premium quality fabric perfect for your next creation.',
      price: Math.floor(Math.random() * 20000) + 5000,
      images: [url],
      status: 'available' as const,
      collections: this.generateCollections(),
      colors: this.generateColors(),
      createdAt: new Date(),
      updatedAt: new Date(),
      sellerId: '',
    }));

    const collections = this.generateDefaultCollections();

    return { products, collections, steps };
  }

  private async simulateProgress(step: ProcessingStep, duration: number): Promise<void> {
    const interval = 50;
    const steps = duration / interval;
    
    for (let i = 0; i < steps; i++) {
      await new Promise(resolve => setTimeout(resolve, interval));
      step.progress = Math.min(100, Math.round(((i + 1) / steps) * 100));
    }
  }

  private generateCollections(): string[] {
    const allCollections = [
      "Today's Arrivals",
      'Ankara',
      'Lace',
      'Premium',
      'Budget',
      'Blue',
      'Red',
      'Green',
      'Floral',
      'Plain',
    ];
    const count = Math.floor(Math.random() * 3) + 1;
    return allCollections.sort(() => 0.5 - Math.random()).slice(0, count);
  }

  private generateColors(): string[] {
    const colors = ['Blue', 'Red', 'Green', 'Yellow', 'Purple', 'Orange', 'Pink', 'Black', 'White'];
    const count = Math.floor(Math.random() * 3) + 1;
    return colors.sort(() => 0.5 - Math.random()).slice(0, count);
  }

  private generateDefaultCollections() {
    return [
      { id: 'col-1', name: "Today's Arrivals", productIds: [], createdAt: new Date(), sellerId: '' },
      { id: 'col-2', name: 'Ankara', productIds: [], createdAt: new Date(), sellerId: '' },
      { id: 'col-3', name: 'Lace', productIds: [], createdAt: new Date(), sellerId: '' },
      { id: 'col-4', name: 'Premium', productIds: [], createdAt: new Date(), sellerId: '' },
      { id: 'col-5', name: 'Budget', productIds: [], createdAt: new Date(), sellerId: '' },
    ];
  }
}

export const aiService = AIService.getInstance();
