declare module 'pdf-parse' {
  const fn: (data: Buffer | Uint8Array) => Promise<{ text: string; numpages?: number }>;
  export default fn;
}

