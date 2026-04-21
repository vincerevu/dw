/**
 * SSAS API Client Service
 */
import axios, { AxiosInstance } from 'axios';
import type {
  CubeInfo,
  CubeStructure,
  Dimension,
  Measure,
  QueryResult,
  RollUpRequest,
  DrillDownRequest,
  SliceRequest,
  DiceRequest,
  PivotRequest,
  HealthResponse,
  MDXPreviewResponse,
  Member
} from '../types/ssas.types';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

class SSASApiClient {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: API_BASE_URL,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Response interceptor for error handling
    this.client.interceptors.response.use(
      (response) => response,
      (error) => {
        const message = error.response?.data?.detail || error.message;
        console.error('API Error:', message);
        throw new Error(message);
      }
    );
  }

  // Health check
  async healthCheck(): Promise<HealthResponse> {
    const response = await this.client.get<HealthResponse>('/api/ssas/health');
    return response.data;
  }

  // Get cubes
  async getCubes(): Promise<CubeInfo[]> {
    const response = await this.client.get<{ cubes: CubeInfo[]; count: number }>('/api/ssas/cubes');
    return response.data.cubes;
  }

  // Get cube structure
  async getCubeStructure(cubeName: string): Promise<CubeStructure> {
    const response = await this.client.get<CubeStructure>(`/api/ssas/cubes/${cubeName}/structure`);
    return response.data;
  }

  // Get dimensions
  async getDimensions(cubeName: string): Promise<Dimension[]> {
    const response = await this.client.get<{ dimensions: Dimension[]; count: number }>(
      `/api/ssas/cubes/${cubeName}/dimensions`
    );
    return response.data.dimensions;
  }

  // Get measures
  async getMeasures(cubeName: string): Promise<Measure[]> {
    const response = await this.client.get<{ measures: Measure[]; count: number }>(
      `/api/ssas/cubes/${cubeName}/measures`
    );
    return response.data.measures;
  }

  // Execute custom MDX query
  async executeMDXQuery(mdxQuery: string, format: 'structured' | 'cellset' = 'structured'): Promise<QueryResult> {
    const response = await this.client.post<QueryResult>('/api/ssas/query/execute', {
      mdx_query: mdxQuery,
      format,
    });
    return response.data;
  }

  // Roll Up operation
  async performRollUp(request: RollUpRequest): Promise<QueryResult> {
    const response = await this.client.post<QueryResult>('/api/ssas/operations/rollup', request);
    return response.data;
  }

  // Drill Down operation
  async performDrillDown(request: DrillDownRequest): Promise<QueryResult> {
    const response = await this.client.post<QueryResult>('/api/ssas/operations/drilldown', request);
    return response.data;
  }

  // Slice operation
  async performSlice(request: SliceRequest): Promise<QueryResult> {
    const response = await this.client.post<QueryResult>('/api/ssas/operations/slice', request);
    return response.data;
  }

  // Dice operation
  async performDice(request: DiceRequest): Promise<QueryResult> {
    const response = await this.client.post<QueryResult>('/api/ssas/operations/dice', request);
    return response.data;
  }

  // Pivot operation
  async performPivot(request: PivotRequest): Promise<QueryResult> {
    const response = await this.client.post<QueryResult>('/api/ssas/operations/pivot', request);
    return response.data;
  }

  // --- Preview Methods ---

  async previewRollUp(request: RollUpRequest): Promise<string> {
    const response = await this.client.post<MDXPreviewResponse>('/api/ssas/operations/rollup/preview', request);
    return response.data.mdx;
  }

  async previewDrillDown(request: DrillDownRequest): Promise<string> {
    const response = await this.client.post<MDXPreviewResponse>('/api/ssas/operations/drilldown/preview', request);
    return response.data.mdx;
  }

  async previewSlice(request: SliceRequest): Promise<string> {
    const response = await this.client.post<MDXPreviewResponse>('/api/ssas/operations/slice/preview', request);
    return response.data.mdx;
  }

  async previewDice(request: DiceRequest): Promise<string> {
    const response = await this.client.post<MDXPreviewResponse>('/api/ssas/operations/dice/preview', request);
    return response.data.mdx;
  }

  async previewPivot(request: PivotRequest): Promise<string> {
    const response = await this.client.post<MDXPreviewResponse>('/api/ssas/operations/pivot/preview', request);
    return response.data.mdx;
  }

  async getMembers(cubeName: string, levelUniqueName: string): Promise<Member[]> {
    const response = await this.client.post<Member[]>('/api/ssas/metadata/members', {
      cube_name: cubeName,
      level_unique_name: levelUniqueName
    });
    return response.data;
  }

  async getChildren(cubeName: string, memberUniqueName: string): Promise<Member[]> {
    const response = await this.client.post<Member[]>('/api/ssas/metadata/children', {
      cube_name: cubeName,
      member_unique_name: memberUniqueName
    });
    return response.data;
  }
}

// Export singleton instance
export const ssasApi = new SSASApiClient();
