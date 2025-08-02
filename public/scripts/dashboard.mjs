
//Vue research 
  import { createApp, ref, onMounted,onUnmounted } from 'https://cdnjs.cloudflare.com/ajax/libs/vue/3.2.41/vue.esm-browser.prod.js';

  //client socket.io
  import { io } from "https://cdn.socket.io/4.7.2/socket.io.esm.min.js";
  const socket = io();

  document.addEventListener('DOMContentLoaded', () => {
    const appElement = document.getElementById('app');
    //console.log(appElement.dataset); No Problem Here
    const dinosaurId = appElement.dataset.id;
    const nickname = appElement.dataset.nickname;
    const hunger = parseInt(appElement.dataset.hunger, 10);
    const cleanliness = parseInt(appElement.dataset.clean, 10);
    const effort = parseInt(appElement.dataset.effort, 10);
    
    const app = createApp({
      setup() {
        const showEditForm = ref(false);
        
        const dinosaur = ref({
          _id: dinosaurId,
          nickname: nickname,
          hunger: hunger,
          cleanliness:cleanliness,
          effort:effort
        });
    
        const updateHunger = () => {
          fetch(`/get-digitsaur-hunger/${dinosaurId }`)
            .then((response) => response.json())
            .then((data) => {
              if (data.success) {
                dinosaur.value.hunger = data.hunger;
                dinosaur.value.weight = data.weight;
              } else {
                console.error('Failed to update hunger and weight:', data.message);
              }
            })
            .catch((error) => console.error('Error fetching hunger data:', error));
        };

        const feedDinosaur = () => {
          alert("Digitsaur Feeded");
          fetch(`/feed-digitsaur/${dinosaur.value._id}`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ feedAmount: 10 })
          })
          .then(response => response.json())
          .then(data => {
            if (data.success) {
              dinosaur.value.hunger = data.hunger;
              dinosaur.value.weight = data.weight;

              const weightElement = document.querySelector('#dinoweight');
              weightElement.textContent = data.weight;
            } else {
              alert(data.message);
            }
          })
          .catch(error => console.error('Error feeding Digitsaur:', error));
        };

        const updateCleanliness = () => {
          fetch(`/get-digitsaur-cleanliness/${dinosaur.value._id}`)
            .then((response) => response.json())
            .then((data) => {
              if (data.success) {
                dinosaur.value.cleanliness = data.cleanliness;
              } else {
                console.error('Failed to update cleanliness:', data.message);
              }
            })
            .catch((error) => console.error('Error fetching cleanliness data:', error));
        };
        

        const cleanDinosaur = () => {
          alert("Digitsaur Cleaned");
          fetch(`/clean-digitsaur/${dinosaur.value._id}`, {
              method: 'POST',
              headers: {
                  'Content-Type': 'application/json',
              },
              body: JSON.stringify({ cleanAmount: 10 })
          })
          .then(response => response.json())
          .then(data => {
              if (data.success) {
                  dinosaur.value.cleanliness = data.cleanliness;
              } else {
                  alert(data.message);
              }
          })
          .catch(error => console.error('Error cleaning Digitsaur:', error));
      };

      const updateEffort = () => {
        fetch(`/get-digitsaur-effort/${dinosaur.value._id}`)
          .then((response) => response.json())
          .then((data) => {
            if (data.success) {
              dinosaur.value.effort = data.effort;
              dinosaur.value.weight=data.weight;
            } else {
              console.error('Failed to update effort', data.message);
            }
          })
          .catch((error) => console.error('Error fetching effort data:', error));
      };
      

      const trainDinosaur = () => {
        alert("Digitsaur Trained");
        fetch(`/train-digitsaur/${dinosaur.value._id}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ effortAmount: 10 , weightLost :5})
        })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                dinosaur.value.effort = data.effort;
                dinosaur.value.weight = data.weight;

                const weightElement = document.querySelector('#dinoweight');
                weightElement.textContent = data.weight;

            } else {
                alert(data.message);
            }
        })
        .catch(error => console.error('Error training Digitsaur:', error));
    };

      const updateNickname = () => {
        //console.log(dinosaur.value.nickname);
        fetch('/update-nickname', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ nickname: dinosaur.value.nickname })
        })
        .then(response => {
          if (!response.ok) {
            throw new Error('Failed to update nickname');
          }
          return response.json();
        })
        .then(data => {
            alert(data.message); 
            dinosaur.value.nickname = data.newNickname;

            const nicknameElement = document.querySelector('#nickname');
            nicknameElement.textContent = data.newNickname;
          //console.log(data.newNickname);
          //console.log(data);
          showEditForm.value = false;
        })
        .catch(error => {
          console.error('Error updating nickname:', error);
        });
      };

      /*const confirmRelease = () =>{
        let confirmAction = confirm("Are you sure you want to release your Digitsaur?");
        if (confirmAction) {
          return true;
        } else {
          return false;
        }
      }*/

      const confirmRelease = () => {
        let confirmAction = confirm("Are you sure you want to release your Digitsaur?");
        if (confirmAction) {
          fetch('/release', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({}),
          })
          .then(response => {
            if (!response.ok) {
              console.error('Error releasing Digitsaur:', response.statusText);
              alert('Error releasing Digitsaur');
            }else{
              window.location.reload();
            }
          })
          .catch(error => {
            console.error('Error releasing Digitsaur:', error);
            alert('Error releasing Digitsaur');
          });
        } else {
          return false;
        }
      }

      //evologic
      const evolveDinosaur = () => {
        //console.log("Sending ID:", dinosaur.value._id);
        socket.emit('evolve dinosaur', dinosaur.value._id);
  
        socket.on('dinosaur evolved', (evolvedDinosaur) => {
          dinosaur.value = evolvedDinosaur;
          alert('Dinosaur has evolved!');
          window.location.reload();
        });
  
        socket.on('evolution failed -', (message) => {
          alert(message);
        });
      };
      
          
        onMounted(() => {
          const appElement = document.getElementById('app');
          dinosaur.value._id = appElement.dataset.id;
          //dinosaur.value.nickname = appElement.dataset.nickname;
          dinosaur.value.hunger = parseInt(appElement.dataset.hunger, 10);
          dinosaur.value.cleanliness = parseInt(appElement.dataset.clean, 10); 
          dinosaur.value.effort= parseInt(appElement.dataset.effort, 10);

          socket.on('dinosaur evolved', (evolvedDinosaur) => {
            dinosaur.value = evolvedDinosaur;
            alert('Digitsaur has evolved!');
          });
        
          socket.on('evolution failed', (message) => {
            alert(message);
          });

          updateHunger();
          setInterval(updateHunger, 30000);
          updateCleanliness();
          setInterval(updateCleanliness, 30000);
          updateEffort();
          setInterval(updateEffort, 30000);
        });

        onUnmounted(() => {
          socket.off('dinosaur evolved');
          socket.off('evolution failed');
        });
        
        return {
          dinosaur,
          showEditForm,
          feedDinosaur,
          cleanDinosaur,
          trainDinosaur,
          evolveDinosaur,
          updateNickname,
          confirmRelease,
        };
      },
    });
    
    app.mount('#app');
  });
  
  //<script  type="module" src="/scripts/dashboard.mjs"></script>
  

/*LEGACY*/

//feed old logic
/*document.getElementById('feed-button').addEventListener('click', function() {
    alert("Feeded");
    const dinosaurId = '{{dinosaur._id}}';
    fetch(`/feed-digitsaur/${dinosaurId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      // feed, cannot pass info for some reason
      body: JSON.stringify({"feedAmount": "1" })
    })
    .then(response => response.json())
    .then(data => {
      if (data.success) {
        document.getElementById('hunger-progress').value = data.hunger;
      } else {
        alert(data.message);
      }
    })
    .catch(error => console.error('Error feeding Digitsaur:', error));
  });*/
  
  //hunger bar old logic
  /*function updateHungerBar() {
    const dinosaurId = '{{dinosaur._id}}';
    //console.log("update hunger bar");
    fetch(`/get-digitsaur-hunger/${dinosaurId}`)
      .then(response => response.json())
      .then(data => {
        if (data.success && data.hunger !== undefined) {
          document.getElementById('hunger-progress').value = data.hunger;
        } else {
          console.error('Failed to update hunger bar:', data.message);
        }
      })
      .catch(error => console.error('Error fetching hunger data:', error));
  }
  setInterval(updateHungerBar, 30000);//30 sec?
  */

  //old listener
  /*
  document.addEventListener('DOMContentLoaded', function() {
  var editBtn = document.getElementById('editNicknameBtn');
  var nicknameForm = document.getElementById('editNicknameForm');
  editBtn.addEventListener('click', function() {
    nicknameForm.style.display = 'block';
    editBtn.style.display = 'none';
  });
});
*/