import tokensJson from "../tokens.json" with { type: "json" };

export const designTokens = tokensJson;

export type DesignTokens = typeof designTokens;

export const colors = designTokens.color;
export const typography = designTokens.typography;
export const spacing = designTokens.spacing;
export const radius = designTokens.radius;

