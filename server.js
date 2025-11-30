// Using api end points 
import express from 'express';
import cors from 'cors';
import getGeminiResponse from './utils/gemini.js';
import mongoose from 'mongoose';
import chatRoutes from './routers/chat.js';
import authRoutes from './routers/auth.js';

const app = express();
const PORT = process.env.PORT || 8080;



// these are used when frontend is used with backend 
app.use(express.json()); //for parsing incoming requests
app.use(cors()); // for communication b/w frontend and backend

app.get('/', (req, res) => {
  res.send('Server is running');
});

app.use("/api/auth", authRoutes);
app.use("/api", chatRoutes);

app.listen(PORT, () => {
  console.log(`server is running on ${PORT}`);
  connectDB();
})

const connectDB = async () => { // mongodb connection
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("Connected with Database!");
  }
  catch (err) {
    console.log("Failed to connect", err);
  }
};

app.post('/test', async (req, res) => {
  const { message } = req.body;
  // console.log(req.body);
  const reply = await getGeminiResponse(message);
  res.send({ reply });
});
