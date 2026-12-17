
import json, os
S='/workspace/crystalrush-city/crystalrush/apps/web/public/city/v3/scenes/'
G='/city/v7/scenes/'
W,H=1280,720

def walls(top, gap=(560,720), bottom=668):
    return [[0,0,W,top],[0,0,24,H],[W-24,0,24,H],[0,bottom,gap[0],H-bottom],[gap[1],bottom,W-gap[1],H-bottom]]

def scene(id, img, city, cols, inter, npcs=None, spawn=(640,636), indoor=True, k=1.6, music='interior', zones=None, bg='#1c1830', lights=None, extra=None):
    d={"id":id,"width":W,"height":H,"city":city,"spawn":list(spawn),"ground":G+img,"sprites":{},"objects":[],"colliders":cols,
       "interact":inter,"lights":lights or [],"smoke":[],"water":[],"zones":zones or [{"name":city,"x":0,"y":0,"w":W,"h":H}],
       "npcs":npcs or [],"extraSprites":[],"view":720,"charScale":k,"music":music,"bg":bg}
    if indoor: d["indoor"]=True
    if extra: d.update(extra)
    json.dump(d,open(S+id+'.json','w'))

def door(id,prompt,to,at=None,rect=(576,650,128,50),face='down',back=False,kind='door'):
    x,y,w,h=rect; d={"id":id,"prompt":prompt,"x":x,"y":y,"w":w,"h":h,"kind":kind,"to":to,"at":list(at) if at else None,"face":face}
    if back: d["back"]=True
    return d
def talk(id,prompt,npc,rect,kind='talk',**kw):
    x,y,w,h=rect; d={"id":id,"prompt":prompt,"x":x,"y":y,"w":w,"h":h,"kind":kind,"npc":npc}; d.update(kw); return d
def npc(name,sheet,pt,face='down',id=None,route=None,idle=4):
    d={"name":name,"sheet":sheet,"route":route or [list(pt)],"idle":idle,"face":face}
    if id: d["id"]=id
    return d

# ---------------- interiors
scene('arena','arena_v7.webp','Crystal Arena Concourse',
  walls(200)+[[20,170,260,80],[320,170,100,70],[980,170,180,70],[30,340,90,140],[980,270,270,210],[30,520,70,60],[1150,520,80,60]],
  [door('exit_arena','Go outside','arena_ext',(640,330)), talk('gate_pitch','Look through the gates','pitch',(560,200,160,40)), talk('talk_tam','Talk to Usher Tam','tam',(380,330,140,50))],
  [npc('Usher Tam','usher',(450,320),id='tam'), npc('Fan Rio','npc_1',(300,450),route=[[300,450],[820,450],[820,580],[300,580]],idle=2), npc('Fan Dee','npc_5',(900,560),route=[[900,560],[700,300],[480,520]],idle=3)])

scene('toolshop','toolshop_v7.webp','Tool Shop',
  walls(250)+[[490,0,300,300],[90,330,280,150],[20,300,80,100],[20,480,80,130],[920,380,150,120],[1150,330,100,110],[1160,520,90,110]],
  [door('exit_toolshop','Go outside','city',(624,1702)), talk('talk_garo','Talk to Smith Garo','garo',(760,330,160,50))],
  [npc('Smith Garo','smith',(840,320),id='garo')], lights=[[640,200,120,'forge']])

nodes=[('node_0','blue',(75,180)),('node_1','violet',(330,160)),('node_2','amber',(1130,180)),('node_3','violet',(240,420)),('node_4','blue',(540,470)),('node_5','amber',(750,470)),('node_6','blue',(130,545)),('node_7','violet',(975,600))]
mc=[[0,0,W,60],[0,0,40,H],[W-40,0,40,H],[0,660,580,60],[700,660,580,60],[470,140,90,160],[720,140,90,160],[40,300,190,50],[1050,300,190,50]]
mi=[]
for nid,ore,(x,y) in nodes:
    mc.append([x-32,y-40,64,52])
    mi.append({"id":nid,"prompt":"Mine the "+ore+" crystal","x":x-55,"y":y+8,"w":110,"h":56,"kind":"node","ore":ore})
mi.append(talk('talk_foreman','Talk to Foreman Dax','dax',(380,590,140,50)))
mi.append(talk('board_community_mine','Read the Deepvein Union board','community',(150,620,140,40)))
mi.append(door('exit_mine_town','Walk back to the Mine Gate','minegate',(955,270),rect=(580,640,120,60)))
scene('mine','mine_v7.webp','Torch-Lit Crystal Mine',mc,mi,[npc('Foreman Dax','foreman',(450,580),face='right',id='dax')],spawn=(640,630),indoor=False,k=1.4,music='mine',bg='#2a2539',
  lights=[[75,170,40,'crystal'],[330,150,40,'violet'],[1130,170,40,'amber']])

scene('cottage','cottage_v7.webp','Cottage',
  walls(240)+[[40,0,200,290],[270,180,80,90],[880,180,180,110],[1060,200,200,270],[200,320,280,180],[20,480,60,120],[30,390,70,80],[890,500,240,130],[1150,470,110,170]],
  [door('exit_cottage','Go outside','city',back=True), talk('plaque_cottage','Read the House Deed plaque','plaque',(560,250,160,40))])
scene('manor','manor_v7.webp','Manor',
  walls(250)+[[0,0,360,320],[620,0,240,250],[560,250,330,200],[80,330,100,110],[20,330,50,150],[920,380,70,90]],
  [door('exit_manor','Go outside','city',back=True), talk('plaque_manor','Read the House Deed plaque','plaque',(400,260,160,40))])
scene('villa','villa_v7.webp','Villa',
  walls(250)+[[80,300,250,240],[20,480,60,100],[900,330,280,190],[1150,550,80,90],[760,170,160,100]],
  [door('exit_villa','Go outside','city',back=True), talk('plaque_villa','Read the House Deed plaque','plaque',(560,260,160,40))])

scene('exchange','crystal_exchange_v7.webp','Crystal Exchange',
  walls(270)+[[360,200,60,80],[620,200,60,80],[80,320,140,130],[820,320,140,130],[300,340,420,40]],
  [door('exit_exchange','Go outside','exchange_ext',(640,500)), talk('talk_ines','Talk to Ines','ines',(560,280,180,50))],
  [npc('Ines','npc_3',(650,270),id='ines')])

scene('barn','farm_barn_v7.webp','Sunfield Barn',
  walls(270)+[[590,150,90,170],[740,200,280,100],[20,300,120,100],[0,400,100,140],[110,450,90,110],[880,300,100,90],[860,450,130,110]],
  [door('exit_barn','Go outside','farm',(650,300)), talk('use_ladder','Climb the loft ladder','loft',(570,320,130,40)), {"id":"use_chest","prompt":"Open the storage box","x":860,"y":390,"w":140,"h":40,"kind":"chest"}])

scene('farmhouse','farm_house_v7.webp','Sunfield Farmhouse',
  walls(250)+[[1090,0,190,450],[20,240,110,220],[740,350,260,150],[180,310,130,110],[330,290,80,110],[20,480,180,90],[1050,480,100,100],[1150,380,80,90]],
  [door('exit_farmhouse','Go outside','farm',(255,330)), {"id":"use_bed","prompt":"Rest by the fire","x":180,"y":420,"w":140,"h":40,"kind":"bed"}, talk('read_stairs','Look up the stairs','stairs',(1000,440,100,50))])

scene('guild','miners_guild_v7.webp','Miners Guild Hall',
  walls(250)+[[500,0,240,290],[430,220,70,90],[130,320,240,240],[500,330,250,180],[20,320,80,90],[20,480,80,110],[930,360,170,160],[1100,290,140,160],[1100,480,120,130],[20,190,90,90]],
  [door('exit_guild','Go outside','minegate',(190,340)), talk('talk_brann','Talk to Brann','brann',(760,290,160,50)), talk('board_community_guild','Read the Deepvein Union board','community',(150,250,220,40))],
  [npc('Brann','npc_6',(840,280),id='brann')], lights=[[620,200,110,'forge']])

scene('market','supermarket_v7.webp','Crystal City Supermarket',
  walls(260)+[[20,300,80,100],[20,400,60,90],[100,450,330,130],[590,300,320,200],[930,300,320,170],[1150,500,90,90],[20,500,70,80]],
  [door('exit_market','Go outside','city',(304,1702)), talk('talk_mira','Talk to Mira','mira',(160,580,240,50))],
  [npc('Mira','cashier',(300,430),id='mira'), npc('Shopper Lola','npc_3',(520,560),route=[[520,560],[1000,560],[1000,620],[520,620]],idle=3)])

# town hall rooms
scene('townhall','townhall_reception_v7.webp','Town Hall Reception',
  walls(200)+[[470,210,340,140],[190,190,140,70],[940,190,140,70],[340,190,60,60],[780,190,60,60],[880,190,60,60],[20,330,70,80],[1190,330,70,80],[0,470,70,200],[1210,470,70,200]],
  [door('exit_townhall','Go outside','city',(1536,954)), door('door_council','Enter the Council Chamber','th_council',(640,620),rect=(50,190,110,50),face='up'),
   door('door_mayor','Enter the Mayor\'s Office','th_mayor',(640,620),rect=(1120,190,110,50),face='up'), talk('talk_wren','Talk to Clerk Wren','wren',(560,350,160,50))],
  [npc('Clerk Wren','clerk',(640,200),id='wren'), npc('Visitor Ade','npc_4',(400,520),route=[[400,520],[880,520],[880,600],[400,600]],idle=2)])
scene('th_mayor','townhall_mayor_v7.webp',"Mayor's Office",
  walls(250)+[[200,0,230,300],[40,0,160,270],[430,0,160,270],[750,280,330,170],[800,450,180,70],[1150,200,80,110],[20,470,80,90],[1130,500,80,80]],
  [door('exit_th_mayor','Back to Reception','townhall',(1170,270)), talk('talk_mayor','Talk to Mayor Hollis','mayor',(700,520,420,60))],
  [npc('Mayor Hollis','mayor',(860,270),id='mayor')])
scene('th_council','townhall_council_v7.webp','Council Chamber',
  walls(190)+[[560,100,160,130],[30,170,250,390],[1000,170,250,390],[370,250,540,150],[370,400,100,160],[800,400,100,160]],
  [door('exit_th_council','Back to Reception','townhall',(110,270)), talk('talk_bea','Talk to Councillor Bea','bea',(560,500,160,60)), door('door_records','Enter the Records Room','th_records',(640,620),rect=(900,600,200,50),face='up')],
  [npc('Councillor Bea','councillor',(640,470),id='bea')])
scene('th_records','townhall_records_v7.webp','Records Room',
  walls(260)+[[20,240,170,320],[140,420,100,100],[180,300,200,120],[610,300,220,110],[690,410,50,50],[900,260,90,160]],
  [door('exit_th_records','Back to the Council Chamber','th_council',(1000,640)), talk('read_vault','Inspect the vault door','vault',(560,260,160,40)), talk('read_records','Read the town register','records',(380,300,200,60))])

# ---------------- exteriors
farm_cols=[[60,50,370,240],[490,0,300,250],[960,30,170,220],[1130,60,130,210],[820,190,110,90],[920,240,80,50],[530,360,650,270],[270,470,40,130],[420,470,40,130],[0,380,110,150],[1200,370,80,160],[0,0,110,120]]
scene('farm','farm_exterior_v7.webp','Sunfield Farm',farm_cols,
  [door('door_farmhouse','Enter the Farmhouse','farmhouse',(640,630),rect=(215,285,90,45),face='up'), door('door_barn','Enter the Barn','barn',(640,630),rect=(600,250,100,45),face='up'),
   talk('talk_grower','Talk to Grower Juno','juno',(800,290,130,50)), talk('board_community_farm','Read the Greenfield Co-op board','community',(830,280,90,10)),
   door('exit_farm_town','Walk back to Crystal Hollow','city',(2880,1344),rect=(0,320,40,140),kind='travel'), door('exit_farm_town2','Walk back to Crystal Hollow','city',(2880,1344),rect=(300,690,140,30),kind='travel')],
  [npc('Grower Juno','grower',(880,320),id='juno')],spawn=(70,400),indoor=False,k=1.35,music='farm',bg='#3a5a2a',
  extra={"farmGrid":{"x":555,"y":391,"w":594,"h":218,"cols":8,"rows":3}})

dock_cols=[[30,70,353,420],[555,70,600,400],[383,70,172,200],[60,500,80,80],[130,520,90,60],[335,470,30,60],[525,480,30,60],[560,520,110,80],[660,520,70,80],[740,540,140,60],[1155,60,125,150]]
scene('dock','fishing_pond_v7.webp','Crystal Lake',dock_cols,
  [{"id":"fish_end","prompt":"Cast your line","x":395,"y":275,"w":150,"h":70,"kind":"fish","spot":[470,200]},
   talk('talk_angler','Talk to Captain Rook','rook',(900,580,140,60)), talk('board_community_dock','Read the Tidecasters Guild board','community',(760,600,120,40)),
   door('exit_dock_town','Walk back to Crystal Hollow','city',(160,1344),rect=(1240,520,40,180),kind='travel'), door('exit_dock_town2','Walk back to Crystal Hollow','city',(160,1344),rect=(1240,200,40,120),kind='travel')],
  [npc('Captain Rook','angler',(980,600),face='left',id='rook')],spawn=(1180,620),indoor=False,k=1.35,music='lake',bg='#2a5a3a',
  extra={"water":[[40,100,330,380],[570,100,570,340]]})

scene('minegate','miners_guild_mine_gate_v7.webp','Mine Gate Road',
  [[0,0,300,280],[640,0,210,230],[1060,0,220,240],[1100,240,180,480],[0,380,60,60],[190,500,80,70],[860,330,110,100],[300,180,120,120],[560,260,110,70],[590,450,200,60],[90,430,110,130],[540,520,100,150],[800,440,100,140],[980,180,90,150]],
  [door('door_guild','Enter the Miners Guild','guild',(640,630),rect=(140,270,100,50),face='up'), door('door_mine','Enter the Crystal Mine','mine',(640,630),rect=(880,190,150,60),face='up',kind='travel'),
   door('exit_minegate_town','Walk back to Crystal Hollow','city',(1536,176),rect=(230,680,240,40),kind='travel')],
  [], spawn=(350,640), indoor=False, k=1.35, music='mine', bg='#5a3a22')

scene('arena_ext','crystal_arena_ext_v7.webp','Crystal Arena Plaza',
  [[0,0,570,250],[710,0,570,250],[300,160,90,250],[890,160,90,250],[0,250,300,210],[980,250,300,210],[0,580,520,140],[760,580,520,140]],
  [door('door_arena','Enter the Crystal Arena','arena',(640,636),rect=(570,230,140,60),face='up'),
   door('exit_arena_town','Walk back to Crystal Hollow','city',(464,1250),rect=(0,460,40,120),kind='travel'), door('exit_arena_town2','Walk back to Crystal Hollow','city',(464,1250),rect=(1240,460,40,120),kind='travel'), door('exit_arena_town3','Walk back to Crystal Hollow','city',(464,1250),rect=(520,690,240,30),kind='travel')],
  [npc('Fan Kio','npc_2',(500,520),route=[[500,520],[800,520],[640,400]],idle=3)], spawn=(640,520), indoor=False, k=1.35, music='town', bg='#4a3a22')

scene('exchange_ext','crystal_exchange_ext_v7.webp','Crystal Exchange Square',
  [[160,0,410,400],[710,0,410,400],[570,0,140,300],[160,390,170,80],[950,390,170,80],[0,640,280,80],[1000,640,280,80],[0,0,120,350],[1160,0,120,350]],
  [door('door_exchange','Enter the Crystal Exchange','exchange',(640,636),rect=(570,300,140,60),face='up'),
   door('exit_exchange_town','Walk back to Crystal Hollow','city',(2496,620),rect=(420,690,440,30),kind='travel')],
  [], spawn=(640,600), indoor=False, k=1.35, music='town', bg='#4a3a22')

scene('park','hollow_park_cart_station_v7.webp','Hollow Park',
  [[55,150,290,270],[720,130,210,230],[470,440,280,90],[880,470,330,80],[250,0,300,130],[1000,0,280,200]],
  [talk('cart_park','Ride the cart','otto',(170,420,220,60),kind='cart'),
   door('exit_park_town','Walk back to Crystal Hollow','city',(1292,320),rect=(1240,200,40,200),kind='travel'), door('exit_park_town2','Walk back to Crystal Hollow','city',(1292,320),rect=(500,690,300,30),kind='travel')],
  [npc('Otto','npc_4',(420,430),id='otto'), npc('Strolling Mae','npc_5',(560,600),route=[[560,600],[1000,600],[1000,420],[640,420]],idle=3)],
  spawn=(560,620), indoor=False, k=1.35, music='town', bg='#3a5a2a')

# ---------------- city patches
c=json.load(open(S+'city.json'))
for it in c['interact']:
    if it['id']=='door_arena': it.update({"to":"arena_ext","at":[640,520],"face":"up","prompt":"Go to the Crystal Arena"})
    if it['id']=='talk_exchange': it.update({"kind":"door","to":"exchange_ext","at":[640,600],"face":"up","prompt":"Go to the Crystal Exchange"}); it.pop('npc',None)
    if it['id']=='talk_guild': it.update({"kind":"door","to":"minegate","at":[200,360],"face":"down","prompt":"Go to the Miners Guild"}); it.pop('npc',None)
    if it['id']=='talk_station': it.update({"kind":"cart","prompt":"Ride the cart (fast travel)"})
    if it['id']=='exit_mine': it.update({"to":"minegate","at":[350,640],"prompt":"Travel to the Mine Gate"})
    if it['id']=='exit_dock': it.update({"at":[1180,620],"prompt":"Travel to Crystal Lake"})
    if it['id']=='exit_farm': it.update({"at":[70,400]})
    if it['id']=='door_townhall': it.update({"at":None})
c['music']='town'
json.dump(c,open(S+'city.json','w'))
print('ok')
