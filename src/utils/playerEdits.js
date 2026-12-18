export function playerEditPatch(details, values, photoPath) {
 const patch={};
 const name=values.real_name.trim();
 if(name && name!==String(details?.real_name || '')) patch.real_name=name;
 if(values.birth_date && values.birth_date!==String(details?.birth_date || '')) patch.birth_date=values.birth_date;
 if(photoPath && photoPath!==details?.photo_path) patch.photo_path=photoPath;
 return patch;
}
export function photoExtension(file) {
 const types={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'};
 if(!types[file?.type] || file.size<=0 || file.size>5242880) throw new Error('PLAYER_PHOTO_INVALID');
 return types[file.type];
}
