import { NextResponse } from 'next/server';
import type { ApiResponse } from '@/types/domain';

interface HealthStatus {
  status: 'ok';
  service: string;
  timestamp: string;
}

export async function GET() {
  const usingGoApi = Boolean(process.env.GO_API_BASE_URL?.trim());

  const payload: ApiResponse<HealthStatus> = {
    success: true,
    data: {
      status: 'ok',
      service: 'van-du-api',
      timestamp: new Date().toISOString(),
    },
    meta: {
      version: '1.0.0',
      backend: usingGoApi ? 'go-api' : 'nextjs-in-memory',
      storage: usingGoApi ? 'delegated-to-go' : 'in-memory',
      runtime: 'nextjs-route-handler',
    },
  };

  return NextResponse.json(payload, { status: 200 });
}
