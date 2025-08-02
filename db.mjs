import mongoose from 'mongoose';

const mongooseOpts = {
  useNewUrlParser: true,
  useUnifiedTopology: true,
};

mongoose.connect(process.env.DSN,mongooseOpts)
  .then(() => {
    console.log('connected to database');
  })
  .catch((err) => {
    console.log(err);
  });

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
  },
  hash: String, // Store the password hash
});

const digitsaurSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  digitsaur: {
    type: String,
    default: 'Unknown Digitsaur' 
  },
  nickname: {
    type: String,
    default: ''
  },
  evolutionStage: {
    type: String,
    default: 'Lv1'
  },
  age: {
    type: Number,
    default: 0
  },
  hunger: {
    type: Number,
    default: 5
  },
  weight: {
    type: Number,
    default: 1
  },
  cleanliness: {
    type: Number,
    default: 10
  },
  effort: {
    type: Number,
    default: 0
  },
  careMistake: {
    type: Number,
    default: 0 
  },
  birthday: {
    type: Date,
    default: Date.now
  },
  speciesPic: {
    type: String,
    default: '/img/fruitofwish.png'
  },
});


export const User = mongoose.model('User', userSchema);
export const Dinosaur = mongoose.model('Dinosaur', digitsaurSchema);
