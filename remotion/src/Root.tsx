import React from 'react';
import {Composition} from 'remotion';
import {FusionO16, FUSION_FRAMES} from './shots/FusionO16';
import {Ep05Iron, EP05_TOTAL_FRAMES} from './episodes/Ep05Iron';
import {Ep06Hydrogen, EP06_TOTAL_FRAMES} from './episodes/Ep06Hydrogen';
import {Ep07Lithium, EP07_TOTAL_FRAMES} from './episodes/Ep07Lithium';
import {Ep08Silicon, EP08_TOTAL_FRAMES} from './episodes/Ep08Silicon';
import {Ep09Phosphorus, EP09_TOTAL_FRAMES} from './episodes/Ep09Phosphorus';
import {Ep10Calcium, EP10_TOTAL_FRAMES} from './episodes/Ep10Calcium';
import {Ep11Uranium, EP11_TOTAL_FRAMES} from './episodes/Ep11Uranium';
import {Ep12Lead, EP12_TOTAL_FRAMES} from './episodes/Ep12Lead';
import {Ep13Technetium, EP13_TOTAL_FRAMES} from './episodes/Ep13Technetium';
import {Ep14Beryllium, EP14_TOTAL_FRAMES} from './episodes/Ep14Beryllium';
import {Ep15Neon, EP15_TOTAL_FRAMES} from './episodes/Ep15Neon';
import {Ep16Platinum, EP16_TOTAL_FRAMES} from './episodes/Ep16Platinum';
import {Ep17Nitrogen, EP17_TOTAL_FRAMES} from './episodes/Ep17Nitrogen';
import {Ep18Sodium, EP18_TOTAL_FRAMES} from './episodes/Ep18Sodium';
import {Ep19Magnesium, EP19_TOTAL_FRAMES} from './episodes/Ep19Magnesium';
import {Carousel} from './carousels/Carousel';
import {CoverHydrogen, CoverLithium, CoverPhosphorus, CoverSilicon} from './covers/Covers';

// 1080x1920, 30 fps: same canvas as the Python engine, so shots can be cut into episodes.
export const Root: React.FC = () => (
  <>
    <Composition id="FusionO16" component={FusionO16} durationInFrames={FUSION_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Ep05Iron" component={Ep05Iron} durationInFrames={EP05_TOTAL_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Ep06Hydrogen" component={Ep06Hydrogen} durationInFrames={EP06_TOTAL_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Ep07Lithium" component={Ep07Lithium} durationInFrames={EP07_TOTAL_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Ep08Silicon" component={Ep08Silicon} durationInFrames={EP08_TOTAL_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Ep09Phosphorus" component={Ep09Phosphorus} durationInFrames={EP09_TOTAL_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Ep10Calcium" component={Ep10Calcium} durationInFrames={EP10_TOTAL_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Ep11Uranium" component={Ep11Uranium} durationInFrames={EP11_TOTAL_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Ep12Lead" component={Ep12Lead} durationInFrames={EP12_TOTAL_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Ep13Technetium" component={Ep13Technetium} durationInFrames={EP13_TOTAL_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Ep14Beryllium" component={Ep14Beryllium} durationInFrames={EP14_TOTAL_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Ep15Neon" component={Ep15Neon} durationInFrames={EP15_TOTAL_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Ep16Platinum" component={Ep16Platinum} durationInFrames={EP16_TOTAL_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Ep17Nitrogen" component={Ep17Nitrogen} durationInFrames={EP17_TOTAL_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Ep18Sodium" component={Ep18Sodium} durationInFrames={EP18_TOTAL_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Carousel" component={Carousel} durationInFrames={1} fps={30} width={1080} height={1350} defaultProps={{deck: 'body', i: 0}} />
    <Composition id="Ep19Magnesium" component={Ep19Magnesium} durationInFrames={EP19_TOTAL_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="CoverPhosphorus" component={CoverPhosphorus} durationInFrames={1} fps={30} width={1080} height={1920} />
    <Composition id="CoverHydrogen" component={CoverHydrogen} durationInFrames={1} fps={30} width={1080} height={1920} />
    <Composition id="CoverLithium" component={CoverLithium} durationInFrames={1} fps={30} width={1080} height={1920} />
    <Composition id="CoverSilicon" component={CoverSilicon} durationInFrames={1} fps={30} width={1080} height={1920} />
  </>
);
