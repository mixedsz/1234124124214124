---
title: Flake Ambulance
emoji: 🚑
tagline: A complete EMS job with injuries, treatment, dispatch, hospitals and an AI medic
labels: FiveM, ESX, QBCore, Qbox, Standalone
card: EMS job with real treatment, dispatch tablet, hospitals, death screens and an AI medic.
---

## Overview

Flake Ambulance replaces your ambulance job. Players get injuries on single body parts, medics treat them step by step, and hospitals, dispatch and staff are managed in game.

It comes as two resources: `flake_ambulance` is the script, `flake_ambulance_props` holds the 3D models. You need both.

### Features

- **Injuries** — Gunshots, stab wounds, broken bones, burns, bruises, bleeding and cardiac arrest, each with its own treatment.
- **Death screens** — Four styles for bleeding out and four for being knocked out, changed in game.
- **Stretcher** — Raise, lower, sit the patient up, push it and load it into the ambulance.
- **Dispatch** — Live map with calls and units, plus NPC calls when it is quiet.
- **Tablet** — Patients, reports, staff, vehicles, money, permissions and logs.
- **AI medic** — An ambulance that treats players when no medic is on duty.
- **Hospitals** — Beds, garages, pharmacies, lifts and more, placed in game. 14 maps have their places ready.
- **Waking up** — Players open their eyes in a hospital bed and get out of it.
- **Insurance and invoices** — Players pay by cash or card.
- **Character kill** — Needs a permit from an admin. Includes bodies, DNA and body bags.
- **Placeable items** — Wheelchairs, trauma bags, medical cases, cones and warning signs.

### Requirements

| Dependency | Purpose | Required |
|---|---|---|
| flake_ambulance_props | Models for the stretcher, wheelchair, bags, cone and sign | Yes |
| ox_lib | Callbacks, keybinds and helpers | Yes |
| oxmysql | Database | Yes |
| OneSync | Synced objects and players | Yes |
| ESX, QBCore or Qbox | Jobs, money and characters. Also runs standalone | No |
| ox_target or qb-target | Target instead of walking up and pressing E | No |
| flake_crutch | Crutches after treatment | No |

## Installation

### Step 1 — Remove Your Old Ambulance Job

Stop and remove `esx_ambulancejob`, `qb-ambulancejob`, `qbx_medical`, `wasabi_ambulance` or any other ambulance job. Two at once do not work.

### Step 2 — Drop the Resources

Put `flake_ambulance` and `flake_ambulance_props` in your `resources` folder. Do not rename them.

### Step 3 — Add the Items

| Your inventory | File | Where it goes |
|---|---|---|
| ox_inventory | `install/items_ox.txt` | Inside the list in `ox_inventory/data/items.lua` |
| qb-inventory, ps-inventory, lj-inventory | `install/items_qb.txt` | Inside the list in `qb-core/shared/items.lua` |
| ESX without ox_inventory | `install/items_esx.sql` | Run it on your database |

Copy the pictures from `install/images` into the image folder of your inventory. For ox_inventory that is `web/images`.

### Step 4 — Edit server.cfg

Start it after your framework and your inventory.

```cfg server.cfg
ensure ox_lib
ensure oxmysql
ensure flake_ambulance_props
ensure flake_ambulance

add_ace group.admin flake_ambulance.admin allow
```

Without a framework, also choose who is a medic and who is a boss:

```cfg server.cfg
add_ace group.medic flake_ambulance.medic allow
add_ace group.emsboss flake_ambulance.boss allow
```

A boss needs both permissions.

### Step 5 — Check the Job

Your framework needs a job called `ambulance`. If yours has another name, change `Config.Jobs`. The database tables are created on the first start.

### Step 6 — Set Up Your Hospital

Join the server, type `/hospitals` and choose your map under **New hospital**. See Usage for the details.

> [!WARNING] Maps Are Not Included
> The ready-made hospitals only contain the places. The map itself has to be on your server.

### File Structure

```tree
flake_ambulance/
├── bridge/  -- framework, inventory, target, keys, fuel and HUD
│   ├── client.lua
│   └── server.lua
├── client/
├── hospitals/  -- ready-made hospitals, one file for each map
├── html/
├── install/
│   ├── images/  -- item pictures
│   ├── items_esx.sql
│   ├── items_ox.txt
│   └── items_qb.txt
├── locales/
│   └── en.json  -- all texts
├── server/
├── config.lua  -- main settings
├── config_hospitals.lua  -- hospitals used on the first start
├── config_server.lua  -- admins, society, webhooks
├── fxmanifest.lua
├── README.md
└── shared.lua
flake_ambulance_props/
├── stream/  -- models
└── fxmanifest.lua
```

## Configuration

Most settings are in `config.lua`. Admins, society and webhooks are in `config_server.lua`. Restart the resource after a change.

### Basics

`auto` finds the resource you use by itself.

| Option | Default | Description |
|---|---|---|
| `Config.Locale` | `'en'` | File name in `locales` |
| `Config.Framework` | `'auto'` | `auto`, `esx`, `qb`, `qbox` or `standalone` |
| `Config.Inventory` | `'auto'` | `ox_inventory`, `qb-inventory`, `ps-inventory`, `lj-inventory`, `qs-inventory`, `codem-inventory`, `origen_inventory`, `tgiann-inventory`, `core_inventory` or `framework` |
| `Config.Target` | `'auto'` | `ox_target`, `qb-target` or `none` |
| `Config.TextUI.position` | `'bottom'` | `bottom`, `left` or `right` |
| `Config.Notify` | `'auto'` | `flake`, `ox_lib`, `okokNotify`, `vms_notify`, `brutal_notify`, `esx` or `qb` |
| `Config.Clothing` | `'auto'` | `illenium-appearance`, `fivem-appearance`, `crm-appearance`, `rcore_clothing`, `0r-clothingv2`, `17mov_CharacterSystem`, `qb-clothing`, `skinchanger` or `none` |
| `Config.Stress` | `'auto'` | `jg-stress-addon`, `hud` or `none` |
| `Config.Dispatch` | `'flake'` | `flake`, `ps-dispatch`, `cd_dispatch` or `qs-dispatch`. The built-in tablet always gets the call too |
| `Config.Jobs` | `{ 'ambulance' }` | Jobs that count as medics. Each job has its own tablet |
| `Config.JobLabels` | `ambulance` | Name shown for each job |
| `Config.BossGrade` | `3` | This grade and higher can open everything on the tablet |
| `Config.NeedDuty` | `true` | Medics must be on duty to use their tools |
| `Config.AdminTablet` | `true` | Admins with the ambulance job see every tablet page |

### Keys

```lua config.lua
Config.Keys = { menu = 'F6', tablet = 'F7', accept = 'U', next = 'RIGHT', previous = 'LEFT' }
```

Players can change their keys in the GTA settings under Key Bindings > FiveM.

### Death and Knockout

These options are in `Config.Death`.

| Option | Default | Description |
|---|---|---|
| `bleedout` | `300` | Seconds on the bleeding out screen |
| `knockout` | `60` | Seconds knocked out |
| `forceHospital` | `0` | Seconds after bleeding out until the player is taken to a hospital. `0` is never |
| `crawl` | `true` | Crawl while bleeding out |
| `wakeHealth` | `130` | Health after a knockout or hospital. `100` is dead, `200` is full |
| `noRegen` | `true` | Turns off GTA's health regeneration |
| `saveOnLeave` | `true` | Players who leave while down are still down when they return |
| `style` | `'bar'` | `bar`, `cinema`, `pulse` or `fade` |
| `koStyle` | `'count'` | `count`, `dizzy`, `eyes` or `small` |
| `livePlayer` | `'body'` | `body`, `live`, `photo` or `off` |
| `voice.knockout` | `true` | Can talk while knocked out |
| `voice.bleeding` | `true` | Can talk while bleeding out |
| `voice.passedOut` | `false` | Can talk after bleeding out |
| `koBlur` | `true` | Blurry, swaying view while knocked out |
| `loseItems` | `false` | Empties the inventory when waking up at a hospital |
| `hospitalPrice` | `0` | Price for waking up at a hospital |
| `knockoutWeapons` | 7 weapons | Weapons that knock out instead of wound |

`style`, `koStyle`, `livePlayer` and `voice` are only start values. Change them in game with `/hospitals` under **Death and knockout**.

### Waking Up

These options are in `Config.Wake`.

| Option | Default | Description |
|---|---|---|
| `style` | `'bed'` | `bed` wakes up in a free bed, `basic` stands next to it |
| `camera` | `true` | A camera shows how the player gets up |
| `aid.kind` | `false` | `'crutch'`, `'wheelchair'` or `false`. Needs `flake_crutch` |
| `aid.minutes` | `10` | How long they have it |
| `aid.onlyBrokenLeg` | `true` | Only after a broken leg |

### AI Medic

These options are in `Config.AIMedic`.

| Option | Default | Description |
|---|---|---|
| `enabled` | `true` | Turns it on or off |
| `maxMedics` | `0` | Only offered while this many medics or fewer are on duty |
| `key` | `'H'` | Key on the death screen |
| `wait` | `0` | Seconds after calling EMS until it can be called |
| `cooldown` | `300` | Seconds until the same player can use it again |
| `price` | `500` | Invoice after the treatment. `0` is free |
| `payTime` | `45` | Seconds to pay. Not paid means the player goes back down |
| `arrive` | `'drive'` | `drive` comes over the streets, `near` appears around the corner |
| `near` | `{ 30, 55 }` | Distance in meters for `near` |
| `route` | `{ 80, 160 }` | Distance in meters for `drive`. Stay under 280 |
| `speed` | `55` | Speed in km/h |
| `patience` | `60` | Seconds until it stops trying to get through traffic |
| `siren` | `true` | Siren on the way |
| `vehicle` | `'ambulance'` | Vehicle model |
| `medics` | 2 paramedics | Ped models |
| `time` | `14` | Seconds the treatment takes |
| `after` | `'here'` | `here` gets up on the spot, `hospital` wakes up at the closest hospital |
| `health` | `160` | Health after it |
| `aid.kind` | `'crutch'` | `'crutch'`, `'wheelchair'` or `false`. Needs `flake_crutch` |
| `aid.minutes` | `10` | How long they have it |
| `aid.onlyBrokenLeg` | `false` | Only after a broken leg |

### Injuries and Treatment

`steps` is what a medic has to use, in this order. `bleed` is the health lost on every tick.

```lua config.lua
Config.Injuries = {
    bleeding = { steps = { 'gauze' },            damage = 12, bleed = 2 },
    gunshot  = { steps = { 'gauze', 'sutures' }, damage = 34, bleed = 3 },
    stab     = { steps = { 'gauze', 'sutures' }, damage = 26, bleed = 3 },
    fracture = { steps = { 'splint' },           damage = 28, limp = true },
    bruise   = { steps = { 'bandage' },          damage = 12 },
    burn     = { steps = { 'bandage' },          damage = 22 },
    cardiac  = { steps = { 'saline', 'mask' },   damage = 40 },
}
```

`Config.Treatments` links each step to an item and a time in milliseconds. `Config.SelfCare` does the same for items players use on themselves.

| Option | Default | Description |
|---|---|---|
| `Config.BleedTick` | `12` | Seconds between losing blood |
| `Config.MinDamage` | `5` | Weaker hits do not injure |
| `Config.CrashSpeed` | `75` | km/h lost at once in a crash before it hurts |
| `Config.FallDamage` | `true` | Falls cause injuries |

### Calls

| Option | Default | Description |
|---|---|---|
| `Config.Calls.cooldown` | `60` | Seconds between two calls from one player |
| `Config.Calls.show` | `20` | Seconds a new call stays on screen |
| `Config.Calls.autoRemove` | `20` | Minutes until an old call disappears |
| `Config.Calls.command` | `'ems'` | Command that calls an ambulance. `false` is off |
| `Config.NpcCalls.enabled` | `true` | Calls from NPCs |
| `Config.NpcCalls.every` | `{ 12, 20 }` | Minutes between two calls |
| `Config.NpcCalls.waits` | `5` | Minutes until the call is gone |
| `Config.NpcCalls.onlyWithoutPlayers` | `true` | Only when no player needs help |
| `Config.NpcCalls.pay` | `{ 350, 700 }` | Money for the society |
| `Config.NpcCalls.places` | 10 places | Where NPC calls happen |

### Stretcher and Vehicles

Add your own ambulance to `Config.Stretcher.vehicles`. `turn = 90` puts the stretcher sideways, `0` lengthways.

```lua config.lua
vehicles = {
    [`ambulance`] = { pos = vec3(0.0, -2.75, 0.02), turn = 90.0, doors = { 2, 3 } },
    [`lguard`]    = { pos = vec3(0.0, -1.9, 0.35), turn = 0.0, doors = { 5 } },
},
```

To get the numbers, load a stretcher, stand next to the vehicle and type `/emsfit`. Move it into place and press Enter. The line is copied for you.

`Config.Props` sets the items, models and limits of everything players can place. `Config.PropsStay` (default `30`) is how many minutes they stay after the player leaves.

### Shops, Insurance and Vehicles

| Option | Default | Description |
|---|---|---|
| `Config.Pharmacy.medic` | 17 items | What medics can buy. `tab` is the page, `kit` is the amount in **Fill my kit** |
| `Config.Pharmacy.everyone` | 3 items | What everyone can buy |
| `Config.Insurance.plans` | 1, 3 and 6 days | Length and price of each plan |
| `Config.Insurance.discount` | `50` | Percent off at the treatment desk and when waking up at a hospital |
| `Config.LocalHelp.price` | `750` | Price at the treatment desk |
| `Config.LocalHelp.time` | `20` | Seconds the treatment takes |
| `Config.LocalHelp.onlyWithoutMedics` | `true` | Only when no medic is on duty |
| `Config.Vehicles` | 3 vehicles | What the boss can buy on the tablet. `grade` is the lowest rank that may use it |

### Crutches and Map

| Option | Default | Description |
|---|---|---|
| `Config.Crutches.resource` | `'flake_crutch'` | Name of the crutch resource. Without it these options are skipped |
| `Config.Crutches.afterBrokenLeg` | `true` | Asks the medic to give crutches after a broken leg |
| `Config.Crutches.inRecord` | `true` | Crutches and wheelchairs show up in the patient file |
| `Config.Map.dark` | Rockstar's map server | Tiles of the dark dispatch map |
| `Config.Map.satellite` | Rockstar's map server | Tiles of the satellite dispatch map |
| `Config.BloodTypes` | 8 blood types | Blood types on the tablet. Each character keeps the same one |

### Character Kill

These options are in `Config.CK`.

| Option | Default | Description |
|---|---|---|
| `enabled` | `true` | Turns it on or off |
| `distance` | `3.0` | Distance to the victim |
| `methods` | 11 methods | Causes of death to choose from |
| `bodyDays` | `3` | Real days until a body disappears |
| `kick` | `true` | Kicks the player when the character is dead |

### Server Settings

| Option | Default | Description |
|---|---|---|
| `SvConfig.AdminAce` | `'flake_ambulance.admin'` | Permission for admins |
| `SvConfig.AdminGroups` | `admin`, `superadmin`, `god` | ESX and QBCore groups that count as admin |
| `SvConfig.Admins` | empty | Single people, such as `['license:xxxx'] = true` |
| `SvConfig.Society` | `'auto'` | `Renewed-Banking`, `qb-banking`, `qb-management`, `esx_addonaccount`, `okokBanking`, `fd_banking`, `tgg-banking` or `built_in` |
| `SvConfig.RevivePay` | `250` | What the society gets for every patient saved |
| `SvConfig.MaxInvoice` | `25000` | Highest invoice a medic can write |

Paste a webhook for each log you want. Leave it empty to turn that log off.

```lua config_server.lua
SvConfig.Logs = {
    death = 'YOUR_DISCORD_WEBHOOK', revive = '', treatment = '', money = '', tablet = '', admin = '', ck = '',
}
```

### Language

Copy `locales/en.json`, translate it and set `Config.Locale` to the new file name.

## Usage

### Keys

| Key | What it does |
|---|---|
| F6 | EMS menu |
| F7 | Tablet |
| U | Accept a call |
| Left and Right | Look through the calls |
| G | On the death screen: call EMS |
| H | On the death screen: call the AI medic |
| E | On the death screen: choose a hospital when the timer is over |

### Hospitals

Type `/hospitals`, press **New hospital** and choose your map. Everything is placed for you. Move a place if it is a bit off, then press **Save**.

| File | Hospital |
|---|---|
| `flake_pillbox` | Pillbox Hill Medical Center, Flake |
| `pillbox` | Pillbox Hill Medical Center, GTA |
| `gabz_pillbox` | Pillbox Hill Medical Center, Gabz |
| `kiiya_pillbox` | Pillbox Hill Medical Center, Kiiya |
| `hane_pillbox` | Pillbox Hill Medical Center, Hane |
| `diables_pillbox` | Pillbox Hill Medical Center, Diables |
| `fiv3devs_pillbox` | Pillbox Hill Medical Center, Fiv3Devs |
| `kiiya_eclipse` | Eclipse Medical Center, Kiiya |
| `fm_alta` | Alta Hospital, FM |
| `ajaxon_seoul` | Little Seoul Hospital, Ajaxon |
| `nteam_seoul` | Little Seoul Hospital, NTeam |
| `prompts_sandy` | Sandy Shores Hospital, Prompts |
| `sandy` | Sandy Shores Medical Center, GTA |
| `wxmaps_sanandreas` | San Andreas Hospital, WX Maps |

For any other map choose **Empty**, then **Walk me through it**. Stand at each place and press E. **Save file** writes it into the `hospitals` folder.

### Beds

Open your hospital in `/hospitals`, go to Beds and press **Set up beds**. Look at a bed and press E.

| Key | What it does |
|---|---|
| Arrows | Move the body |
| Q and E | Height |
| Mouse wheel | Turn |
| Shift | Slower |
| Space | Show how a player gets up |
| Enter | Save the bed |
| Backspace | Done |

The circle on the floor is where the player stands up. Green is good, red means there is no room. Press **Save** in the window when you are done.

### Death and Knockout Screens

Open `/hospitals` and go to **Death and knockout**. Choose the styles, what is shown of the player and who can talk. **Show me** plays a style without dying. You can also mute or unmute a single player who is down.

### Hiding Your Own HUD

The death screen is on top of other windows. To hide your HUD too, add it to `HideOtherHud` in `bridge/client.lua`.

## Items

| Item | Label | What it is for |
|---|---|---|
| `bandage` | Bandage | Bruises and burns. Players can use it to stop bleeding |
| `clotgauze` | Clotting gauze | Stops heavy bleeding |
| `tourniquet` | Tourniquet | Holds the blood in an arm or leg for a while |
| `suturekit` | Suture kit | Closes gunshot and stab wounds |
| `splint` | Splint | Broken bones |
| `saline` | Saline | Cardiac arrest |
| `valvemask` | Valve mask | Cardiac arrest, with CPR |
| `medkit` | First aid kit | Players stop bleeding and heal |
| `painkillers` | Painkillers | Walk without a limp for a while |
| `ems_gps` | EMS GPS | Shows a medic to the team on the map |
| `ems_stretcher` | Stretcher | Placeable, medics only |
| `ems_wheelchair` | Wheelchair | Placeable |
| `ems_medbag` | Trauma bag | Placeable storage, comes packed, medics only |
| `ems_medcase` | Medical case | Smaller storage, comes packed, medics only |
| `ems_cone` | Traffic cone | Placeable, medics only |
| `ems_sign` | Warning sign | Placeable, medics only |
| `body_bag` | Body bag | Collects a body |
| `bodybag_full` | Full body bag | A collected body |
| `dna_swab` | DNA swab | Takes a sample from a body |
| `dna_sample` | DNA sample | For the laboratory |
| `ems_paper` | Medical paper | A printed paper from the hospital |

## Commands

You can rename most of them in `Config.Commands`. `/ems` is in `Config.Calls.command`.

| Command | Who | What it does |
|---|---|---|
| `/ems [message]` | Everyone | Calls an ambulance |
| `/emstablet` | Medics | Opens the tablet |
| `/emsduty` | Medics | Starts or ends duty |
| `/hospitals` | Admins | Hospitals, death screen and knockout screen |
| `/ckmenu` | Admins | Character kill permits |
| `/revive [id]` | Admins | Revives a player, or yourself without an ID |
| `/revive all` | Admins | Revives everyone |
| `/healplayer [id]` | Admins | Heals a player and removes all injuries |
| `/killplayer [id]` | Admins | Brings a player down |
| `/emsfit` | Admins | Fits the loaded stretcher to your vehicle |

## Events

Both are server events for your own scripts.

| Event | Parameters | When |
|---|---|---|
| `flake_ambulance:playerDown` | `src`, `cause` | A player starts bleeding out. `cause` has `region` and `type` |
| `flake_ambulance:revived` | `src` | A player is back up |

```lua server.lua
AddEventHandler('flake_ambulance:playerDown', function(src, cause)
    print(('%s is down: %s, %s'):format(GetPlayerName(src), cause.type, cause.region))
end)
```

## Exports

### Server

| Export | Returns |
|---|---|
| `Revive(src, health)` | `true` when it worked. `health` is optional |
| `IsDown(src)` | `true` while the player is down or knocked out |
| `GetState(src)` | `'ok'`, `'ko'`, `'down'` or `'dead'` |
| `GetInjuries(src)` | List of injuries |
| `AddInjury(src, region, kind)` | Nothing |
| `MedicCount(job)` | Number of medics on duty. Without `job` it counts all of them |
| `IsInsured(src)` | `true` with valid insurance |
| `NewCall(job, data)` | ID of the new call |

Regions are `head`, `body`, `larm`, `rarm`, `lleg` and `rleg`. Kinds are the names in `Config.Injuries`.

```lua server.lua
exports.flake_ambulance:AddInjury(src, 'larm', 'gunshot')

exports.flake_ambulance:NewCall('ambulance', {
    title = 'Car crash',
    text = 'Two people are hurt',
    x = 215.0, y = -810.0, z = 30.7,
    street = 'Legion Square',
})
```

### Client

| Export | Returns |
|---|---|
| `IsDown()` | `true` while you are down or knocked out |
| `GetState()` | `'ok'`, `'ko'`, `'down'` or `'dead'` |
| `GetInjuries()` | List of your injuries |
| `OpenTablet()` | Nothing. Opens the tablet for a medic |
| `ShowText(key, text)` | Nothing. Shows the text UI |
| `HideText()` | Nothing. Hides it again |

```lua client.lua
exports.flake_ambulance:ShowText('E', 'Open the door')
exports.flake_ambulance:HideText()
```

## Database

All tables are created on the first start. There is no SQL file to run, except `install/items_esx.sql` for ESX without ox_inventory.

| Table | What it holds |
|---|---|
| `flake_ems_state` | Health state and injuries of each character |
| `flake_ems_hospitals` | Your hospitals |
| `flake_ems_insurance` | Insurance |
| `flake_ems_patients` | Patient files |
| `flake_ems_docs` | Reports, visits and papers |
| `flake_ems_calls` | Call history |
| `flake_ems_duty` | Hours on duty |
| `flake_ems_staff` | Badge numbers |
| `flake_ems_ranks` | Tablet permissions of each rank |
| `flake_ems_society` | Money of the built-in society |
| `flake_ems_money` | Society payments |
| `flake_ems_vehicles` | Hospital vehicles |
| `flake_ems_bags` | Packed bags |
| `flake_ems_owed` | Items waiting for a player |
| `flake_ems_log` | Tablet log |
| `flake_ems_conditions` | Conditions for patient files |
| `flake_ems_permits` | Character kill permits |
| `flake_ems_killed` | Killed characters |

## Troubleshooting

| Issue | Fix |
|---|---|
| The console says `flake_ambulance_props is missing` | Add `ensure flake_ambulance_props` before `ensure flake_ambulance` |
| The console says the props are the wrong version | Replace `flake_ambulance_props` with the one from the same download and restart the server |
| Two death screens, or players are revived twice | An old ambulance job is still running. Remove it |
| `/hospitals` says you are not allowed | Add `add_ace group.admin flake_ambulance.admin allow` to `server.cfg` and make sure you are in that group |
| Medics cannot use their tools | They have to be on duty. Use `/emsduty` or set `Config.NeedDuty` to `false` |
| Items do nothing or have no picture | Add the items from `install` and copy `install/images` into your inventory |
| The dispatch map stays empty | It loads from Rockstar's map server. Check that players can reach the links in `Config.Map` |
| Muting does not work while down | It needs a voice script built on Mumble, such as pma-voice |
