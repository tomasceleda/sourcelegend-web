export interface Pages { frame: string; bodies: Map<string, { title: string; html: string }>; assets: Map<string, { type: string; data: Uint8Array }> }
