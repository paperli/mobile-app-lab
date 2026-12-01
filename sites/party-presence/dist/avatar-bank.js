/* Shared avatar catalog. Original game assets; profile framing only. */
(() => {
  'use strict';
  const groups = [
  {
    "id": "ays",
    "name": "Are You Smarter",
    "short": "Are You Smarter"
  },
  {
    "id": "poker",
    "name": "Poker",
    "short": "Poker"
  },
  {
    "id": "pool",
    "name": "Weekend Pool",
    "short": "Pool"
  },
  {
    "id": "knockout",
    "name": "Knockout District",
    "short": "Knockout"
  },
  {
    "id": "mee",
    "name": "Mee Studio",
    "short": "Mee Studio"
  }
];
  const characters = [
  {
    "id": "ays-01",
    "name": "Contestant 01",
    "group": "ays",
    "game": "Are You Smarter"
  },
  {
    "id": "ays-02",
    "name": "Contestant 02",
    "group": "ays",
    "game": "Are You Smarter"
  },
  {
    "id": "ays-03",
    "name": "Contestant 03",
    "group": "ays",
    "game": "Are You Smarter"
  },
  {
    "id": "ays-04",
    "name": "Cap Kid",
    "group": "ays",
    "game": "Are You Smarter"
  },
  {
    "id": "ays-05",
    "name": "Contestant 05",
    "group": "ays",
    "game": "Are You Smarter"
  },
  {
    "id": "ays-06",
    "name": "Contestant 06",
    "group": "ays",
    "game": "Are You Smarter"
  },
  {
    "id": "ays-host",
    "name": "The Host",
    "group": "ays",
    "game": "Are You Smarter",
    "scale": 1.8,
    "y": 8,
    "origin": "43% 0%",
    "position": "50% 0%"
  },
  {
    "id": "pool-big-mick-doyle",
    "name": "Big Mick Doyle",
    "group": "pool",
    "game": "Weekend Pool",
    "position": "50% 18%"
  },
  {
    "id": "pool-bituin-santos",
    "name": "Bituin Santos",
    "group": "pool",
    "game": "Weekend Pool",
    "position": "50% 18%"
  },
  {
    "id": "pool-buddy-okafor",
    "name": "Buddy Okafor",
    "group": "pool",
    "game": "Weekend Pool",
    "position": "50% 18%"
  },
  {
    "id": "pool-fiona-macleod",
    "name": "Fiona Macleod",
    "group": "pool",
    "game": "Weekend Pool",
    "position": "50% 18%"
  },
  {
    "id": "pool-hank-delgado",
    "name": "Hank Delgado",
    "group": "pool",
    "game": "Weekend Pool",
    "position": "50% 18%"
  },
  {
    "id": "pool-klaus-brenner",
    "name": "Klaus Brenner",
    "group": "pool",
    "game": "Weekend Pool",
    "position": "50% 18%"
  },
  {
    "id": "pool-kwabena-asante",
    "name": "Kwabena Asante",
    "group": "pool",
    "game": "Weekend Pool",
    "position": "50% 18%"
  },
  {
    "id": "pool-mei-ling-zhao",
    "name": "Mei Ling Zhao",
    "group": "pool",
    "game": "Weekend Pool",
    "position": "50% 18%"
  },
  {
    "id": "pool-rashid-el-masri",
    "name": "Rashid El Masri",
    "group": "pool",
    "game": "Weekend Pool",
    "position": "50% 18%"
  },
  {
    "id": "pool-shanice-clarke",
    "name": "Shanice Clarke",
    "group": "pool",
    "game": "Weekend Pool",
    "position": "50% 18%"
  },
  {
    "id": "pool-yuki-tanaka",
    "name": "Yuki Tanaka",
    "group": "pool",
    "game": "Weekend Pool",
    "position": "50% 18%"
  },
  {
    "id": "pool-ze-perigo",
    "name": "Ze Perigo",
    "group": "pool",
    "game": "Weekend Pool",
    "position": "50% 18%"
  },
  {
    "id": "poker-alien",
    "name": "Alien",
    "group": "poker",
    "game": "Poker"
  },
  {
    "id": "poker-bookie",
    "name": "Bookie",
    "group": "poker",
    "game": "Poker"
  },
  {
    "id": "poker-boss",
    "name": "Boss",
    "group": "poker",
    "game": "Poker"
  },
  {
    "id": "poker-chanteuse",
    "name": "Chanteuse",
    "group": "poker",
    "game": "Poker"
  },
  {
    "id": "poker-croupier",
    "name": "Croupier",
    "group": "poker",
    "game": "Poker"
  },
  {
    "id": "poker-flamingo",
    "name": "Flamingo",
    "group": "poker",
    "game": "Poker"
  },
  {
    "id": "poker-fox",
    "name": "Fox",
    "group": "poker",
    "game": "Poker"
  },
  {
    "id": "poker-magician",
    "name": "Magician",
    "group": "poker",
    "game": "Poker"
  },
  {
    "id": "poker-owl",
    "name": "Owl",
    "group": "poker",
    "game": "Poker"
  },
  {
    "id": "poker-robot",
    "name": "Robot",
    "group": "poker",
    "game": "Poker"
  },
  {
    "id": "knockout-ace",
    "name": "Ace",
    "group": "knockout",
    "game": "Knockout District"
  },
  {
    "id": "knockout-ali",
    "name": "Ali",
    "group": "knockout",
    "game": "Knockout District"
  },
  {
    "id": "knockout-aravind",
    "name": "Aravind",
    "group": "knockout",
    "game": "Knockout District"
  },
  {
    "id": "knockout-ben",
    "name": "Ben",
    "group": "knockout",
    "game": "Knockout District"
  },
  {
    "id": "knockout-bezos",
    "name": "Bezos",
    "group": "knockout",
    "game": "Knockout District"
  },
  {
    "id": "knockout-billy",
    "name": "Billy",
    "group": "knockout",
    "game": "Knockout District"
  },
  {
    "id": "knockout-brad",
    "name": "Brad",
    "group": "knockout",
    "game": "Knockout District"
  },
  {
    "id": "knockout-brendan",
    "name": "Brendan",
    "group": "knockout",
    "game": "Knockout District"
  },
  {
    "id": "knockout-brick",
    "name": "Brick",
    "group": "knockout",
    "game": "Knockout District"
  },
  {
    "id": "knockout-byron",
    "name": "Byron",
    "group": "knockout",
    "game": "Knockout District"
  },
  {
    "id": "knockout-chef",
    "name": "Chef",
    "group": "knockout",
    "game": "Knockout District"
  },
  {
    "id": "knockout-dario",
    "name": "Dario",
    "group": "knockout",
    "game": "Knockout District"
  },
  {
    "id": "knockout-dj",
    "name": "DJ",
    "group": "knockout",
    "game": "Knockout District"
  },
  {
    "id": "knockout-elon",
    "name": "Elon",
    "group": "knockout",
    "game": "Knockout District"
  },
  {
    "id": "knockout-fielder",
    "name": "Fielder",
    "group": "knockout",
    "game": "Knockout District"
  },
  {
    "id": "knockout-grandma",
    "name": "Grandma",
    "group": "knockout",
    "game": "Knockout District"
  },
  {
    "id": "knockout-guillermo",
    "name": "Guillermo",
    "group": "knockout",
    "game": "Knockout District"
  },
  {
    "id": "knockout-hemant",
    "name": "Hemant",
    "group": "knockout",
    "game": "Knockout District"
  },
  {
    "id": "knockout-holmes",
    "name": "Holmes",
    "group": "knockout",
    "game": "Knockout District"
  },
  {
    "id": "knockout-igor",
    "name": "Igor",
    "group": "knockout",
    "game": "Knockout District"
  },
  {
    "id": "knockout-james",
    "name": "James",
    "group": "knockout",
    "game": "Knockout District"
  },
  {
    "id": "knockout-jensen",
    "name": "Jensen",
    "group": "knockout",
    "game": "Knockout District"
  },
  {
    "id": "knockout-lin",
    "name": "Lin",
    "group": "knockout",
    "game": "Knockout District"
  },
  {
    "id": "knockout-matan",
    "name": "Matan",
    "group": "knockout",
    "game": "Knockout District"
  },
  {
    "id": "knockout-max",
    "name": "Max",
    "group": "knockout",
    "game": "Knockout District"
  },
  {
    "id": "knockout-newcomer",
    "name": "Eric",
    "group": "knockout",
    "game": "Knockout District"
  },
  {
    "id": "knockout-nikesh",
    "name": "Nikesh",
    "group": "knockout",
    "game": "Knockout District"
  },
  {
    "id": "knockout-ninja",
    "name": "Ninja",
    "group": "knockout",
    "game": "Knockout District"
  },
  {
    "id": "knockout-qasar",
    "name": "Qasar",
    "group": "knockout",
    "game": "Knockout District"
  },
  {
    "id": "knockout-robert",
    "name": "Robert",
    "group": "knockout",
    "game": "Knockout District"
  },
  {
    "id": "knockout-ryan",
    "name": "Ryan",
    "group": "knockout",
    "game": "Knockout District"
  },
  {
    "id": "knockout-sam",
    "name": "sama",
    "group": "knockout",
    "game": "Knockout District"
  },
  {
    "id": "knockout-skater",
    "name": "Skater",
    "group": "knockout",
    "game": "Knockout District"
  },
  {
    "id": "knockout-talia",
    "name": "Talia",
    "group": "knockout",
    "game": "Knockout District"
  },
  {
    "id": "knockout-zuckerberg",
    "name": "Zuckerberg",
    "group": "knockout",
    "game": "Knockout District"
  },
  {
    "id": "fox",
    "name": "Milo",
    "group": "mee",
    "game": "Mee Studio"
  },
  {
    "id": "rabbit",
    "name": "Clover",
    "group": "mee",
    "game": "Mee Studio"
  },
  {
    "id": "bear",
    "name": "Teddy",
    "group": "mee",
    "game": "Mee Studio"
  },
  {
    "id": "cat",
    "name": "Cleo",
    "group": "mee",
    "game": "Mee Studio"
  },
  {
    "id": "frog",
    "name": "Pip",
    "group": "mee",
    "game": "Mee Studio"
  },
  {
    "id": "penguin",
    "name": "Poppy",
    "group": "mee",
    "game": "Mee Studio"
  }
];
  const byID = new Map(characters.map(character=>[character.id,Object.freeze(character)]));
  const resolve = id => byID.get(id) || byID.get('ays-04');
  const imageURL = id => `assets/portraits/${resolve(id).id}.webp`;
  const imageStyle = id => {
    const c=resolve(id);
    return `object-position:${c.position||'50% 50%'};transform:translate(0,${c.y||0}%) scale(${c.scale||1});transform-origin:${c.origin||'50% 50%'}`;
  };
  window.PartyAvatarBank=Object.freeze({characters:Object.freeze(characters),groups:Object.freeze(groups),resolve,imageURL,imageStyle,has:id=>byID.has(id)});
})();
