import { randomUUID } from 'node:crypto';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';

const TABLE_NAME = process.env.TABLE_NAME;
const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const ALLOWED_MEALS = new Set(['Breakfast', 'Lunch', 'Snacks', 'Dinner']);
const ALLOWED_LOCATIONS = new Set([
  'Main Mess',
  'Boys Hostel Mess',
  'Girls Hostel Mess',
  'Other'
]);

const headers = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store'
};

function response(statusCode, payload) {
  return { statusCode, headers, body: JSON.stringify(payload) };
}

function cleanText(value, maxLength = 250) {
  if (typeof value !== 'string') return '';
  return value.trim().replace(/[<>]/g, '').slice(0, maxLength);
}

function validRating(value) {
  return Number.isInteger(value) && value >= 1 && value <= 5;
}

async function getRecentFeedback(limit = 100) {
  const result = await ddb.send(new QueryCommand({
    TableName: TABLE_NAME,
    KeyConditionExpression: 'PK = :pk',
    ExpressionAttributeValues: { ':pk': 'FEEDBACK' },
    ScanIndexForward: false,
    Limit: limit
  }));
  return result.Items ?? [];
}

export const handler = async (event) => {
  try {
    const method = event.requestContext?.http?.method;
    const path = event.rawPath;

    if (method === 'POST' && path.endsWith('/feedback')) {
      let body;
      try {
        body = JSON.parse(event.body || '{}');
      } catch {
        return response(400, { error: 'Request body must be valid JSON.' });
      }

      const meal = cleanText(body.meal, 20);
      const location = cleanText(body.location, 40);
      const rating = Number(body.rating);
      const taste = Number(body.taste);
      const hygiene = Number(body.hygiene);
      const freshness = Number(body.freshness);
      const comment = cleanText(body.comment, 250);

      if (!ALLOWED_MEALS.has(meal)) return response(400, { error: 'Select a valid meal.' });
      if (!ALLOWED_LOCATIONS.has(location)) return response(400, { error: 'Select a valid mess location.' });
      if (![rating, taste, hygiene, freshness].every(validRating)) {
        return response(400, { error: 'All ratings must be between 1 and 5.' });
      }

      const createdAt = new Date().toISOString();
      const feedbackId = randomUUID();
      const item = {
        PK: 'FEEDBACK',
        SK: `${createdAt}#${feedbackId}`,
        feedbackId,
        createdAt,
        meal,
        location,
        rating,
        taste,
        hygiene,
        freshness,
        comment
      };

      await ddb.send(new PutCommand({ TableName: TABLE_NAME, Item: item }));
      return response(201, { message: 'Feedback submitted.', feedback: item });
    }

    if (method === 'GET' && path.endsWith('/feedback')) {
      const items = await getRecentFeedback(50);
      return response(200, { feedback: items });
    }

    if (method === 'GET' && path.endsWith('/stats')) {
      const items = await getRecentFeedback(500);
      const total = items.length;
      const averageRating = total
        ? Number((items.reduce((sum, item) => sum + item.rating, 0) / total).toFixed(1))
        : 0;
      const lowRatingCount = items.filter((item) => item.rating <= 2).length;
      const mealBreakdown = Object.fromEntries(
        [...ALLOWED_MEALS].map((meal) => {
          const subset = items.filter((item) => item.meal === meal);
          const avg = subset.length
            ? Number((subset.reduce((sum, item) => sum + item.rating, 0) / subset.length).toFixed(1))
            : 0;
          return [meal, { count: subset.length, averageRating: avg }];
        })
      );
      const locationBreakdown = Object.fromEntries(
        [...ALLOWED_LOCATIONS].map((location) => [
          location,
          items.filter((item) => item.location === location).length
        ])
      );
      return response(200, {
        total,
        averageRating,
        lowRatingCount,
        mealBreakdown,
        locationBreakdown,
        updatedAt: new Date().toISOString()
      });
    }

    return response(404, { error: 'Route not found.' });
  } catch (error) {
    console.error('MessPulse API error:', error);
    return response(500, { error: 'Unexpected server error. Please try again.' });
  }
};
