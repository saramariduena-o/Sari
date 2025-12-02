import { GoogleGenAI } from "@google/genai";
import { EducationalFact } from "../types";

const FALLBACK_FACTS: Record<string, EducationalFact> = {
  'Tortuga Gigante': {
    title: 'Tortuga Gigante',
    animal: 'Tortuga',
    content: '¡Las tortugas gigantes de Galápagos pueden vivir más de 100 años y dormir hasta 16 horas al día!'
  },
  'Piquero Patas Azules': {
    title: 'Piquero de Patas Azules',
    animal: 'Piquero',
    content: '¡Sus patas son azules debido a los pigmentos de los peces que comen! Mientras más azules, más saludables son.'
  },
  'Iguana Marina': {
    title: 'Iguana Marina',
    animal: 'Iguana',
    content: 'Es el único lagarto del mundo que puede nadar en el mar para buscar alimento. ¡Pueden aguantar la respiración 30 minutos!'
  },
  'Conservación': {
    title: 'Misión Cumplida',
    animal: 'Kawi',
    content: '¡Gracias por limpiar la playa! Recuerda: reducir, reutilizar y reciclar ayuda a mantener las islas seguras.'
  }
};

export const getAnimalFact = async (animalName: string): Promise<EducationalFact> => {
  if (!process.env.API_KEY) {
    console.warn("API Key not found, using fallback content.");
    return FALLBACK_FACTS[animalName] || FALLBACK_FACTS['Conservación'];
  }

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    const prompt = `
      Eres un experto guía naturalista de las Islas Galápagos para niños.
      Genera un dato curioso, educativo y divertido sobre: ${animalName}.
      
      Reglas:
      1. Máximo 25 palabras.
      2. Tono alegre y motivador.
      3. Enfocado en conservación o biología única.
      4. Idioma: Español.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    const text = response.text.trim();
    
    return {
      title: `¡Encontraste a un ${animalName}!`,
      animal: animalName,
      content: text
    };

  } catch (error) {
    console.error("Gemini API Error:", error);
    // Return fallback if API fails
    const fallbackKey = Object.keys(FALLBACK_FACTS).find(k => animalName.includes(k.split(' ')[0])) || 'Conservación';
    return FALLBACK_FACTS[fallbackKey];
  }
};
