import express from 'express';
import foodRouter from './routes/food';
import recipeRouter from './routes/recipe';
import diaryRouter from './routes/diary';
import mealRouter from './routes/meal';
import measurementsRouter from './routes/measurements';

const app = express();
const PORT = 3000;

app.use(express.json());

// API routes
app.use('/api/food', foodRouter);
app.use('/api/recipe', recipeRouter);
app.use('/api/diary', diaryRouter);
app.use('/api/meals', mealRouter);
app.use('/api/measurements', measurementsRouter);

app.listen(PORT, () => {
    console.log(`Backend running at http://localhost:${PORT}`);
});
