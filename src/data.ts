export type Project = "Huawei" | "Nokia";
export type Status = "Completed" | "WIP" | "On Hold" | "Not Started";
export type Asset = {
  id: string; name: string; project: Project; province: string; location: string;
  status: Status; progress: number; team: string; detail?: string;
};

const nokiaRows: [string,string,string,string,string,string][] = [
["ZM0031","KAMAILA","Central","Chisamba","Alvin","Survey"],
["ZM0122","Mukuyu Farms","Central","Chibombo","Alvin","Survey"],
["ZM0225","CHABA","Northern","Chiengi","Efford","Survey"],
["ZM0844","CHISHIMBA FALLS","Northern","Kasama","Innocent","Survey"],
["ZM0878","LANDLESS CORNER","Central","Chibombo","Alvin","Survey"],
["ZM3712","Shikatenda","Central","Mwembeshi","Hans","Survey"],
["ZM3753","Chibombo Chiyuni","Central","Namutundwe","Hans","Survey"],
["ZM3973","NSOMBO","Northern","Chilubi","Efford","Survey"],
["ZM6006","Kalola","Central","Mwembeshi","Hans","Survey"],
["ZM6026","Chikonkomene Railway Station","Central","Chisamba","Alvin","Survey"],
["ZM6027","Chikonkomene","Central","Kabwe","Alvin","Survey"],
["ZM6056","Kasaba Mission","Northern","Chilubi","Efford","Survey"],
["ZM6168","NSUMBU_1","Northern","Luwingu","Efford","Survey"],
["ZM6173","ZAIN_ZM0202_2","Northern","Kaputa","Innocent","Survey"],
["ZM6338","Nsama","Northern","Kaputa","Innocent","Survey"],
["ZM6339","Chishela","Northern","Kaputa","Innocent","Survey"],
["ZM6340","Kampinda","Northern","Kaputa","Innocent","Survey"],
["ZM6596","KASAMA FARM INST (FARM INSTITUTE)","Northern","Kasama","Innocent","Survey"],
["ZM0679","CHIPEMBI","Central","Chisamba","Alvin","Survey"],
["ZM0435","Zambeef Chisamba","Central","Chibombo","Alvin","Survey"]
];
const huaweiRows: [string,string,string,string,string,string,string,number][] = [
["T0019-T0527","T0019_NDESA_RELOC_T0527_Protea Chisamba Hotel_15G_56M","Central","Kabwe - Chisamba","T0019_NDESA_RELOC","T0527_Protea Chisamba Hotel","TEAM ALVIN SITW",12.5],
["T0030-T0090","T0030_CHISAMBA_T0090_CHIPEMBI_2","Central","Chibombo","T0030_CHISAMBA","T0090_CHIPEMBI","TEAM PHILIP SITE",0],
["T0234-T0023","T0234_Christian_Voice_T0023_SHORTHORN_1","Lusaka","Kafue, Lusaka","T0234_Christian_Voice","T0023_SHORTHORN","TEAM SITALI",0],
["T0315-T0010","T0315_NEGANEGA_T0010_KAFUE_1","Southern","Mazabuka, Kafue","T0315_NEGANEGA","T0010_KAFUE","Unassigned",0],
["T0322-T0081","T0322_STATE LODGE POLICE_T0081_YATSANI_1","Lusaka","Lusaka","T0322_STATE LODGE POLICE","T0081_YATSANI","Unassigned",12.5],
["T0480-T0019","T0480W_SC_CHISAMBA PROTEA_T0019_NDESA_RELOC","Central","Chibombo, Kabwe","T0480W_SC_CHISAMBA PROTEA","T0019_NDESA_RELOC","Unassigned",0],
["T2170-T2059","T2170_INFRAC_MADZIMOYO_T2059_MTENGULENI","Eastern","Chipata","T2170_INFRAC_MADZIMOYO","T2059_MTENGULENI","Unassigned",0],
["T3018-T3346","T3018_MPULUNGU_T3346_LUNZUA NEW POWER_1","Northern / Copperbelt","Mpulungu","T3018_MPULUNGU","T3346_LUNZUA NEW POWER STATION","Unassigned",0],
["T3021-T3556","T3021_NCHELENGE_T3556_Kashikishi","Luapula","Nchelenge","T3021_NCHELENGE","T3556_Kashikishi","Unassigned",0],
["T3074-T3220","T3074_SAMFYA_T3220_CHILUBI_1","Luapula / Northern","Samfya, Chilubi","T3074_SAMFYA","T3220_CHILUBI","Unassigned",0],
["T3096-T3595","T3096_KALANTEKWE_2 BB_T3595_SHIWANGANDU_BUFALLO CAMP","Northern / Muchinga","Kasama, Mpika","T3096_KALANTEKWE_2 BB","T3595_SHIWANGANDU_BUFALO CAMP","Unassigned",0],
["T3106-T3509","T3509-T3106_HWonair","Muchinga / Northern","Chinsali, Kasama","T3106_LUBU_FARM BB","T3509_Shauli (Zain_Zm02","Unassigned",0],
["T3117-T3018","T3117_MUNYEZI (REL)_T3018_MPULUNGU","Northern","Mbala, Mpulungu","T3117_MUNYEZI (REL)","T3018_MPULUNGU","Unassigned",0],
["T3125-T3141","T3125_SERENJE HILL BB_T3141_KATUNGA BB","Central","Kapiri-Mposhi","T3125_SERENJE HILL BB","T3141_KATUNGA BB","Unassigned",0],
["T3459-NOP03","T3459_Nsama_NOP0329_1","Northern","Mporokoso, Kaputa","T3459_Nsama","NOP0329","Unassigned",0],
["T3474-T3459","T3474_Kampinda_T3459_Nsama_1","Northern","Mporokoso","T3474_Kampinda","T3459_Nsama","Unassigned",0],
["T3526-T3118","T3526_Chito A (Mununga Re_T3118_MUSO BB","Muchinga","Mpika, Kapiri-Mposhi","T3526_Chito A (Mununga Re","T3118_MUSO BB","Unassigned",0],
["T3732-T3081","T3732_KAZEMBE PRIMARY SCHOOL_T3081_Ilonda","Muchinga / Northern","Nakonde, Kasama","T3732_KAZEMBE PRIMARY SCHOOL","T3081_Ilonda","Unassigned",0]
];

export const initialAssets: Asset[] = [
  ...nokiaRows.map(([id,name,province,location,team,task]) => ({
    id,name,project:"Nokia" as const,province,location,status:"Not Started" as Status,progress:0,team:team+" Nokia Team",detail:task
  })),
  ...huaweiRows.map(([id,name,province,location,siteA,siteB,team,progress]) => ({
    id,name,project:"Huawei" as const,province,location,status:"Not Started" as Status,progress,team,detail:siteA+" ↔ "+siteB
  }))
];
export const nokiaTeams = ["Alvin Nokia Team","Efford Nokia Team","Innocent Nokia Team","Hans Nokia Team"];
export const huaweiTeams = ["TEAM ALVIN SITW","TEAM PHILIP SITE","TEAM SITALI","Unassigned"];
export const provinces = ["Central","Copperbelt","Eastern","Luapula","Lusaka","Muchinga","Northern","North-Western","Southern","Western"];
