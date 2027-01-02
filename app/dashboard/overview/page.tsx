"use client";
import {useCreativeLibrary} from "@/lib/useCreativeLibrary";
import OverviewView from "./OverviewView";
export default function OverviewPage(){const {creatives,loading,error,refresh}=useCreativeLibrary();return <OverviewView recentCreatives={creatives} loading={loading} libraryLoadError={error} refreshLibrary={()=>void refresh()}/>;}
