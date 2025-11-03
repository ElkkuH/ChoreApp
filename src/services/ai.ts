import * as FileSystem from 'expo-file-system';

export async function analyzeImage(base64Image: string): Promise<string> {
  try {
    console.log('Starting image analysis...');
    
    if (!base64Image) {
      throw new Error('No image data provided');
    }

    // Remove data URL prefix if present (e.g., "data:image/png;base64,")
    const cleanBase64 = base64Image.replace(/^data:image\/[a-z]+;base64,/, '');

    const projectId = process.env.EXPO_PUBLIC_GOOGLE_CLOUD_PROJECT_ID;
    const apiKey = process.env.EXPO_PUBLIC_GOOGLE_CLOUD_VISION_API_KEY;

    if (!apiKey) {
      console.error('Google Cloud API key is missing');
      return 'Error: API key is missing';
    }

    console.log('Making API request to Google Cloud Vision...');
    
    // Prepare the request body
    const requestBody = {
      requests: [
        {
          image: {
            content: cleanBase64,
          },
          features: [
            {
              type: 'LABEL_DETECTION',
              maxResults: 10,
            },
            {
              type: 'OBJECT_LOCALIZATION',
              maxResults: 10,
            },
          ],
        },
      ],
    };

    // Call Google Cloud Vision API
    const response = await fetch(
      `https://vision.googleapis.com/v1/images:annotate?key=${apiKey}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      }
    );

    console.log('API Response status:', response.status);
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error('API request failed:', errorText);
      throw new Error(`API request failed: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    console.log('API Response data:', data);
    
    if (!data.responses || !data.responses[0]) {
      throw new Error('Invalid response format from API');
    }

    // Extract labels and objects from the response
    const labels = data.responses[0]?.labelAnnotations?.map((label: any) => label.description) || [];
    const objects = data.responses[0]?.localizedObjectAnnotations?.map((obj: any) => obj.name) || [];
    
    console.log('Detected labels:', labels);
    console.log('Detected objects:', objects);
    
    // Combine and format the results
    const allItems = [...new Set([...labels, ...objects])];
    const suggestion = allItems.length > 0
      ? `Based on the image, I see: ${allItems.join(', ')}. This might suggest tasks like cleaning, organizing, or maintenance.`
      : 'No specific items detected in the image.';

    console.log('Final suggestion:', suggestion);
    return suggestion;
  } catch (error) {
    console.error('Error analyzing image:', error);
    return 'Failed to analyze image: ' + (error as Error).message;
  }
} 