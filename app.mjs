import express from 'express'
import session from 'express-session'
import path from 'path'
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import url from 'url';

import './config.mjs';
import './db.mjs';
import { User,Dinosaur } from './db.mjs'

//port
const port = process.env.PORT || 3000;

//Mongoose
import mongoose from 'mongoose';

const app = express();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

//Socket io
import { createServer } from 'http';
import { Server } from 'socket.io';

const httpServer = createServer(app);
const io = new Server(httpServer);


io.on('connection', (socket) => {
  console.log('a user connected');

  socket.on('update digitsaur', (dinosaurData) => {
    io.emit('digitsaur updated', dinosaurData);
  });

  socket.on('evolve dinosaur', async (dinoId) => {
    try {
      const dinosaur = await Dinosaur.findById(dinoId);
      const evolvedDinosaur = await evolveDinosaur(dinosaur);
      socket.emit('dinosaur evolved', evolvedDinosaur);
    } catch (error) {
      socket.emit('evolution failed', error.message);
    }
  });

  socket.on('disconnect', () => {
    console.log('user disconnected');
  });
});

//autoupdate by node-cron
import cron from 'node-cron';

//Legacy aging system
/*ron.schedule('0 0 * * *', async () => {
  console.log('Running daily age update task');
  try {
    const dinosaurs = await Dinosaur.find({});

    const updatePromises = dinosaurs.map(dinosaur => {
      const timeDiff = Date.now() - dinosaur.birthday.getTime();
      const newAge = Math.floor(timeDiff / (1000 * 60 * 60 * 24));
      return Dinosaur.findByIdAndUpdate(dinosaur._id, { age: newAge });
    });
    
    await Promise.all(updatePromises);

    console.log('All dinosaurs have been aged successfully.');
  } catch (error) {
    console.error('Failed to update dinosaur ages:', error);
  }
});*/

//parameter deplete
/*
   try {
    const dinosaurs = await Dinosaur.find();
    for (const dinosaur of dinosaurs) {
      //hunger
      if (dinosaur.hunger > 0) {
        dinosaur.hunger -= 1;
        await dinosaur.save();
        //console.log(`Hunger decreased for ${dinosaur.nickname} to ${dinosaur.hunger}`);
      }

      if(dinosaur.cleanliness > 0){
        dinosaur.cleanliness -= 1;
    
        await dinosaur.save();
      }
    }
  } catch (error) {
    console.error('Error reducing hunger:', error);
  }
*/

cron.schedule('*/5 * * * *', async () => {
  try {
    const dinosaurs = await Dinosaur.find();

    await Promise.all(dinosaurs.map(async (dinosaur) => {//Higher Order Function

      if(dinosaur.evolutionStage!='death'){
      // Decrease hunger
      if (dinosaur.hunger > 0) {
        dinosaur.hunger -= 1;
      }

      // Decrease cleanliness
      if (dinosaur.cleanliness > 0) {
        dinosaur.cleanliness -= 1;
      }

      //Effort?
      if (dinosaur.effort >= 2) {
        dinosaur.effort-= 2;
      }
    }

      // Save the changes
      await dinosaur.save();
    }));

    console.log('Hunger and cleanliness decreased for all dinosaurs.');
  } catch (error) {
    console.error('Error reducing hunger and cleanliness:', error);
  }
});

//care mistake logic
cron.schedule('*/30 * * * *', async () => {
  try {
    const dinosaurs = await Dinosaur.find();

    await Promise.all(dinosaurs.map(async (dinosaur) => {//Higher Order Function
      if(dinosaur.evolutionStage!='death'){
      if (dinosaur.hunger <= 0 || dinosaur.cleanliness <= 0 || dinosaur.effort <= 0 || dinosaur.weight>=99) {
        dinosaur.careMistake += 1;
      }

      if(dinosaur.hunger <= 0 && dinosaur.weight>0){
        dinosaur.weight-=1;
      }
    }

      // Save the changes
      await dinosaur.save();
    }));

    console.log('Mistake calculated for all dinosaurs.');
  } catch (error) {
    console.error('Error calculating mistake:', error);
  }
});



// set hbs engine
app.set('view engine', 'hbs');

//Middleware!
app.use((req, res, next) => {
    //console.log("Middleware!");
    next();
});

app.use(session({
  secret: 'my-secret-key',
  resave: false,
  saveUninitialized: true,
}));

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

//Home Page
app.get('/', (req, res) => {
  res.redirect('/home');
});

app.get('/home', (req, res) => {
  if(req.session.userId){
    res.redirect('/dashboard');
  }else{
    res.render('home', {title: 'Home Page'});
  }
});

// Login
app.post('/home', async (req, res) => {
  try {
    const { username, password } = req.body;
    const user = await User.findOne({ username });

    if (user && await bcrypt.compare(password, user.hash)) {
      req.session.username = username;
      req.session.userId = user._id;
      
      res.redirect('/dashboard');
    } else {
      res.status(401).send('Authentication failed');
    }
  } catch (error) {
    console.log(error);
    res.status(500).send('Internal server error');
  }
});


//Other Pages

//REgister Page
app.get('/register', (req, res) => {
  res.render('register', {title: 'Register'});
});

/*app.get('/register-success', (req, res) => {
  res.render('register-succcess', {title: 'Register Successful'});
});*/

app.post('/register', async (req, res) => {
  try {
    const { username, password } = req.body;

    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    const newUser = new User({
      username,
      hash: hashedPassword,
    });

    await newUser.save();
    res.render('register-succcess', { title: 'Register Successful', username  });

  } catch (error) {
    console.error(error);
    res.status(500).send('Registration failed');
  }
});

//Dashboard
app.get('/dashboard', (req, res) => {
  if (req.session.userId && req.session.username) {
    res.redirect(`/dashboard/${req.session.username}`);
  } else {
    res.redirect('/home');
  }
});


app.get('/dashboard/:username', async (req, res) => {
  const username = req.params.username;

  if (!req.session.userId) {
    return res.redirect('/home');
  }

  try {
    const userId = new mongoose.Types.ObjectId(req.session.userId);

    await updateDinosaurAges(userId);

    const dinosaur = await Dinosaur.findOne({ user: userId }).populate('user');

    if (!dinosaur) {
      return res.render('dashboard', { 
        title: 'Dashboard', 
        username: req.session.username, 
        message: 'You have not had Digitsaur yet. Please adopt one.'
      });
    }

    //died logic
    if(dinosaur.careMistake >= 20){
      dinosaur.evolutionStage='death';
    }

    res.render('dashboard', { 
      title: 'Dashboard', 
      username: req.session.username,
      dinosaur: dinosaur,
      birthday: dinosaur.birthday.toISOString().replace(/T.*$/, ''),
      isDead:dinosaur.evolutionStage=='death',
    });
  } catch (error) {
    console.error(error);
    res.status(500).send('Server Error');
  }
});



//logout button
app.post('/logout', (req, res) => {
  req.session.destroy((err) => {
      if (err) {
          console.error(err);
          res.status(500).send('Logout failed');
      } else {
          res.redirect('/');
      }
  });
});

//Adopt Digitsaur
app.post('/adopt', async (req, res) => {
  try {
    
    const userId = req.session.userId;
    const digitsaur ='Babysaur';
    let nickname = '';

    req.body.nickname == ''? nickname = digitsaur : nickname = req.body.nickname;

    const newDinosaur = new Dinosaur({//constructor
      user: userId,
      nickname:nickname, 
      digitsaur:digitsaur,
      evolutionStage:"Lv1",
      speciesPic : "/img/"+ digitsaur+".png",
    });

    await newDinosaur.save();

    res.redirect('/dashboard');
  } catch (error) {
    console.error('Adoption failed:', error);
    res.status(500).send('Unable to adopt a Digitsaur at this time.');
  }
});


app.post('/release', async (req, res) => {
  const userId = req.session.userId;

  if (!userId) {
    return res.status(401).send('You need to be logged in to release a dinosaur.');
  }

  try {
    await Dinosaur.deleteOne({ user: userId });
    res.redirect('/dashboard');
  } catch (error) {
    console.error('Error releasing dinosaur:', error);
    res.status(500).send('Error releasing dinosaur.');
  }

});

//update nickname new logic
app.post('/update-nickname', async (req, res) => {
  try {
    const userId = req.session.userId;
    const { nickname } = req.body;

    //console.log('body: '+ JSON.stringify(req.body));

    const dinosaur = await Dinosaur.findOne({ user: userId });
    if (dinosaur) {
      dinosaur.nickname = nickname && nickname.trim() ? nickname.trim() : dinosaur.digitsaur;
      await dinosaur.save();
      res.json({ message: 'Nickname updated successfully' , newNickname: nickname});
    } else {
      res.status(404).json({ error: 'Dinosaur not found' });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server Error' });
  }
});


//AJAX Feed
app.post('/feed-digitsaur/:id', async (req, res) => {
  try {
    //console.log('Headers:', req.headers);
    //console.log('Body:', req.body);
    const dinosaurId = req.params.id;
    let feedAmount = Number(req.body.feedAmount);
    
    if (isNaN(feedAmount)) {
      //return res.status(400).json({ success: false, message: 'Invalid feed amount.' });
      feedAmount=10;
    }

    const dinosaur = await Dinosaur.findById(dinosaurId);

    if (typeof dinosaur.hunger !== 'number' || isNaN(dinosaur.hunger)) {
      return res.status(500).json({ success: false, message: 'Current hunger level is not a number.' });
    }

    //dinosaur.hunger = 100;
    dinosaur.hunger < 100-feedAmount ? dinosaur.hunger += feedAmount : dinosaur.hunger = 100;


    //add weight after hunger
    dinosaur.weight < 100-feedAmount ? dinosaur.weight += feedAmount : dinosaur.weight = 100;

    await dinosaur.save();

    res.json({ success: true, hunger: dinosaur.hunger, weight: dinosaur.weight });

  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Error feeding Digitsaur.', error: error.message });
  }
});

//precess hunger value
app.get(`/get-digitsaur-hunger/:id`, async (req, res) => {
  try {
    const dinosaur = await Dinosaur.findById(req.params.id);
    if (!dinosaur) {
      return res.status(404).json({ success: false, message: 'Dinosaur not found' });
    }
    res.json({ success: true, hunger: dinosaur.hunger , weight: dinosaur.weight });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
});

//cleaning
app.post('/clean-digitsaur/:id', async (req, res) => {
  try {
    const dinosaurId = req.params.id;
    let cleanAmount = Number(req.body.cleanAmount);
    
    if (isNaN(cleanAmount)) {
      cleanAmount = 10;
    }

    const dinosaur = await Dinosaur.findById(dinosaurId);
    if (!dinosaur) {
      return res.status(404).json({ success: false, message: 'Dinosaur not found' });
    }

    if (typeof dinosaur.cleanliness !== 'number' || isNaN(dinosaur.cleanliness)) {
      return res.status(500).json({ success: false, message: 'Current cleanliness level is not a number.' });
    }


    dinosaur.cleanliness < 100-cleanAmount ? dinosaur.cleanliness += cleanAmount : dinosaur.cleanliness=100;

    await dinosaur.save();

    res.json({ success: true, cleanliness: dinosaur.cleanliness });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Error cleaning Digitsaur.', error: error.message });
  }
});

app.get(`/get-digitsaur-cleanliness/:id`, async (req, res) => {
  try {
    const dinosaur = await Dinosaur.findById(req.params.id);
    if (!dinosaur) {
      return res.status(404).json({ success: false, message: 'Dinosaur not found' });
    }
    res.json({ success: true, cleanliness: dinosaur.cleanliness });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
});

//training
app.post('/train-digitsaur/:id', async (req, res) => {
  try {
    const dinosaurId = req.params.id;
    let effortAmount = Number(req.body.effortAmount);
    let weightLost = Number(req.body.weightLost);

    const dinosaur = await Dinosaur.findById(dinosaurId);
    if (!dinosaur) {
      return res.status(404).json({ success: false, message: 'Dinosaur not found' });
    }

    dinosaur.effort<100-effortAmount? dinosaur.effort += effortAmount:dinosaur.effort=100;

    if(dinosaur.weight>=weightLost){
       dinosaur.weight-=weightLost;
    }

    await dinosaur.save();

    res.json({ success: true, effort: dinosaur.effort, weight: dinosaur.weight });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Error training Digitsaur.', error: error.message });
  }
});

app.get(`/get-digitsaur-effort/:id`, async (req, res) => {
  try {
    const dinosaur = await Dinosaur.findById(req.params.id);
    if (!dinosaur) {
      return res.status(404).json({ success: false, message: 'Dinosaur not found' });
    }
    res.json({ success: true, effort: dinosaur.effort, weight: dinosaur.weight });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
});

//New Aging logic
function calculateAge(birthday) {
  const timeDiff = Date.now() - new Date(birthday).getTime();
  return Math.floor(timeDiff / (1000 * 60 * 60 * 24));
}

async function updateDinosaurAges(userId) {
    const dinosaurs = await Dinosaur.find({ user: userId });
    const updatePromises = dinosaurs.map(dinosaur => {//Higher Order Function
        const newAge = calculateAge(dinosaur.birthday);
        return Dinosaur.findByIdAndUpdate(dinosaur._id, { age: newAge });
    });

    await Promise.all(updatePromises);
}

//Evolution Logic
async function evolveDinosaur(dinosaur) {
//add evolutions
let evotag = false;
//death test
  /*if (dinosaur.age == 0) {
    dinosaur.evolutionStage ="death";
    await dinosaur.save();
    return dinosaur;
  }*/

  if(dinosaur.evolutionStage == "Lv1"){
    if(dinosaur.age>=1){
      dinosaur.digitsaur = "Toothsaur";
      dinosaur.evolutionStage ="Lv2";
      evotag=true;
    }

  }else if(dinosaur.evolutionStage == "Lv2"){
    if(dinosaur.age>=3){
      if(dinosaur.effort>50 && dinosaur.careMistake<4){
        dinosaur.digitsaur = "Arguesaur";
        dinosaur.evolutionStage ="Lv3";
        evotag=true;
      }else{
        dinosaur.digitsaur = "Watersaur";
        dinosaur.evolutionStage ="Lv3";
        evotag=true;
      } 
    }
    }else if(dinosaur.evolutionStage == "Lv3"){
      if(dinosaur.age>=5){
        if(dinosaur.evolutionStage == "Lv3"){
          if(dinosaur.digitsaur=="Arguesaur"){
            if(dinosaur.effort>75 && dinosaur.careMistake<3){
              dinosaur.digitsaur="SuperArguesaur";
            }else if(dinosaur.effort>50){
              dinosaur.digitsaur="Tyrantsaur";
            }else{
              dinosaur.digitsaur="Amoebasaur";
            }
            dinosaur.evolutionStage ="Adult";
            evotag=true;
          }
  
          if(dinosaur.digitsaur=="Watersaur"){
            if(dinosaur.effort>60 && dinosaur.careMistake<4){
              dinosaur.digitsaur="PlesioWatersaur";
            }else if(dinosaur.effort>30){
              dinosaur.digitsaur="Tyrantsaur";
            }else{
              dinosaur.digitsaur="Amoebasaur";
            }
            dinosaur.evolutionStage ="Adult";
            evotag=true;
          }
        }
      }
    }else if(dinosaur.evolutionStage == "adult"){
      if(dinosaur.age>=7){
        if(dinosaur.digitsaur=="Amoebasaur"&&dinosaur.careMistake<0 && dinosaur.effort>90){
          dinosaur.digitsaur="KingBabysaur";
          dinosaur.evolutionStage ="Secret";
          evotag=true;
        }
        else if(dinosaur.careMistake<1 && dinosaur.effort>80){
          dinosaur.digitsaur="SuperMechaArguesaur";
          dinosaur.evolutionStage ="Secret";
          evotag=true;
        }
      }
    }


  if(evotag){
    dinosaur.careMistake = 0;
    dinosaur.effort = 0;
    dinosaur.speciesPic = "/img/"+dinosaur.digitsaur+".png";
    return dinosaur;
  }else{
    throw new Error("Cannot evolve now");
  }
}

//Listen
httpServer.listen(port, () => {
  console.log(`Server is running on port ${port}`);

});

