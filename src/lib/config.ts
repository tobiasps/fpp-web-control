interface ButtonConfig {
    title: string;
    name: string;
    color?: string;
    // FSEQ-effekt som hit-pedalen spiller, mens denne knap kører (uden .eseq)
    hit?: string;
    // Outro-playlist for et Ableton-nummer (fx FX_Outro_Spejlet), som Outro-knappen bruger mens nummeret spiller
    outro?: string;
    // Ableton-nummer: nødstart af denne loop, hvis MIDI-triggeren svigter (tryk to gange på flisen)
    fallback?: string;
    // 'ableton': nummeret startes af Ableton/AbleSet; knappen er kun en markør i sætlisten
    type: 'playlist' |'sequence' | 'sequence-effect' | 'effect' | 'stop' | 'ableton';
}

interface PedalConfig {
    // Taster som en Bluetooth-sidevender-pedal sender (KeyboardEvent.key)
    goKeys: string[];
    hitKeys: string[];
    // Outro: toner den kørende loop over i det hvide pause-logo (FX_Outro_<navn>)
    outroKeys: string[];
    // FSEQ-effekt der spilles oven i, når hit-pedalen trædes
    hitEffect: string;
    // Hit-pedalen skifter mellem disse varianter for hvert tryk: '' = shockwave, '_Vinge', '_Blinder'
    hitVariants: string[];
}

interface Config {
    port: number;
    FPPUrl: string;
    pedal: PedalConfig;
    // 8 predefined buttons for the /control page
    sequences: ButtonConfig[];
}

const config: Config = {
    port: parseInt(process.env.FPPCONTROL_SERVER_PORT || '8080', 10),
    FPPUrl: process.env.FPP_URL || 'http://fpp.local',
    pedal: {
        goKeys: ['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter', 'j', 'J'],
        hitKeys: ['ArrowLeft', 'ArrowUp', 'PageUp', 'f', 'F'],
        outroKeys: ['u', 'U', 'o', 'O'],
        hitEffect: 'HIT_Hvid',
        hitVariants: ['', '_Vinge', '_Blinder'],
    },
    // Adjust these as you like: type can be 'sequence' or 'effect'
    // Sætlisten i rækkefølge. GO starter den klargjorte og klargør den næste (Ableton-numre springes over).
    sequences: [
        { title: 'Terminator',          name: 'LOOP_Terminator',  type: 'playlist', color: '#8a1c1c', hit: 'HIT_Terminator' },
        { title: 'Natten er vores',     name: 'LOOP_Natten',      type: 'playlist', color: '#0b1f6e', hit: 'HIT_Natten', outro: 'FX_Outro_Natten' },
        { title: 'Bankende hjerter',    name: 'LOOP_Hvid',        type: 'playlist', color: '#8c8c8c', hit: 'HIT_Hvid' },
        { title: 'WienerFritzl',        name: 'LOOP_Hvid',        type: 'playlist', color: '#8c8c8c', hit: 'HIT_Hvid', outro: 'FX_Outro_Sort' },
        { title: 'Gulvet',              name: 'SEQ_Gulvet',       type: 'ableton',  color: '#c2187a', fallback: 'LOOP_RoedMagenta' },
        { title: 'Pisser i modvind',    name: 'LOOP_Hvid',        type: 'playlist', color: '#8c8c8c', hit: 'HIT_Hvid' },
        { title: 'Sommer i DK',         name: 'LOOP_GulOrange',   type: 'playlist', color: '#e08a00', hit: 'HIT_GulOrange' },
        { title: 'Sommer i DK – salsa', name: 'LOOP_RoedSparkle', type: 'playlist', color: '#8b0000', hit: 'HIT_RoedSparkle' },
        { title: 'Tændt',               name: 'LOOP_Hvid',        type: 'playlist', color: '#8c8c8c', hit: 'HIT_Hvid' },
        { title: 'Bitchin Betjent',     name: 'LOOP_Bitchin',     type: 'playlist', color: '#1f3fd1', hit: 'HIT_Bitchin', outro: 'FX_Outro_Bitchin' },
        { title: 'Vise Ord',            name: 'SEQ_ViseOrd',      type: 'ableton',  color: '#8c8c8c', fallback: 'LOOP_Hvid' },
        { title: 'Du En Pige',          name: 'SEQ_DuEnPige',     type: 'ableton',  color: '#8b0000', fallback: 'LOOP_RoedSparkle' },
        { title: 'Orden og Dub',        name: 'LOOP_Ild',         type: 'playlist', color: '#d96200', hit: 'HIT_Ild', outro: 'FX_Outro_Ild' },
        { title: 'Problemer',           name: 'LOOP_HvidTurkis',  type: 'playlist', color: '#0a9a9a', hit: 'HIT_HvidTurkis', outro: 'FX_Outro_HvidTurkis' },
        { title: 'Yauwsch',             name: 'LOOP_Hvid',        type: 'playlist', color: '#8c8c8c', hit: 'HIT_Hvid' },
        { title: 'Spejlet',             name: 'SEQ_Spejlet',      type: 'ableton',  color: '#c9a400', outro: 'FX_Outro_Spejlet', fallback: 'LOOP_PinkGul' },
        { title: 'Voksentøj',           name: 'LOOP_RoedMagenta', type: 'playlist', color: '#8b008b', hit: 'HIT_RoedMagenta', outro: 'FX_Outro_RoedMagenta' },
        { title: 'Sexy Slange',         name: 'LOOP_GroenGul',    type: 'playlist', color: '#2e7d0a', hit: 'HIT_GroenGul', outro: 'FX_Outro_GroenGul' },
        { title: 'Stop',                name: 'stop',             type: 'stop' },
    ],
}

export default config;