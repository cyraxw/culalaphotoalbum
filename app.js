// 1) Create a free Supabase project, then paste its Project URL and anon key below.
const SUPABASE_URL = "YOUR_SUPABASE_PROJECT_URL";
const SUPABASE_ANON_KEY = "YOUR_SUPABASE_ANON_KEY";
const configured = SUPABASE_URL.startsWith("https://") && !SUPABASE_URL.includes("YOUR_") && !SUPABASE_ANON_KEY.includes("YOUR_");
const client = configured ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;
const $ = id => document.getElementById(id);
let currentUser = null;

function notice(message){ $("setupNotice").textContent=message; $("setupNotice").classList.remove("hidden"); }
function setAuth(user){
  currentUser=user;
  $("signIn").classList.toggle("hidden",!!user);
  $("signOut").classList.toggle("hidden",!user);
  $("uploadButton").disabled=!user || !$("photo").files.length;
  $("authStatus").textContent=user ? `Signed in as ${user.email}. Your photo is ready to share.` : "Enter your email and we’ll send you a secure sign-in link.";
}
async function refreshGallery(){
  if(!client){$("galleryGrid").innerHTML='<div class="empty">Connect Supabase to publish and view the shared Culala album.</div>';return;}
  const {data,error}=await client.from("photos").select("id,caption,created_at,user_email,storage_path").order("created_at",{ascending:false});
  if(error){$("galleryGrid").innerHTML='<div class="empty">Could not load photos. Check your Supabase setup and table policies.</div>';return;}
  $("photoCount").textContent=`${data.length} ${data.length===1?"memory":"memories"}`;
  if(!data.length){$("galleryGrid").innerHTML='<div class="empty">The album is waiting for its first memory. Be the first to share! ✨</div>';return;}
  $("galleryGrid").innerHTML="";
  data.forEach(item=>{
    const {data:publicData}=client.storage.from("culala-photos").getPublicUrl(item.storage_path);
    const card=document.createElement("article");card.className="photo-card";
    const img=document.createElement("img");img.src=publicData.publicUrl;img.alt=item.caption||"Culala holiday memory";img.loading="lazy";
    const meta=document.createElement("div");meta.className="photo-meta";
    const cap=document.createElement("p");cap.textContent=item.caption||"A Culala holiday memory";
    const small=document.createElement("small");small.textContent=`Shared by ${item.user_email||"Culala community"} · ${new Date(item.created_at).toLocaleDateString()}`;
    meta.append(cap,small);card.append(img,meta);$("galleryGrid").append(card);
  });
}
if(!configured){notice("Setup needed: add your Supabase project URL and anon key in app.js, then run the SQL in README.md. The page design is ready, but shared accounts and uploads need the backend.");setAuth(null);refreshGallery();}
else{
  client.auth.getSession().then(({data})=>setAuth(data.session?.user||null));
  client.auth.onAuthStateChange((_event,session)=>setAuth(session?.user||null));
  refreshGallery();
}
$("signIn").addEventListener("click",async()=>{
  if(!client)return notice("Connect Supabase first. See README.md.");
  const email=$("email").value.trim();if(!email)return $("authStatus").textContent="Please enter your email address.";
  $("signIn").disabled=true;
  const {error}=await client.auth.signInWithOtp({email,options:{emailRedirectTo:location.origin}});
  $("signIn").disabled=false;$("authStatus").textContent=error?error.message:"Sign-in link sent! Check your email (and spam folder).";
});
$("signOut").addEventListener("click",async()=>{if(client)await client.auth.signOut();});
$("photo").addEventListener("change",()=>{
  const file=$("photo").files[0];$("fileName").textContent=file?file.name:"JPG, PNG, WEBP or GIF · up to 8 MB";
  $("uploadButton").disabled=!currentUser||!file;
});
$("uploadForm").addEventListener("submit",async event=>{
  event.preventDefault();if(!client||!currentUser)return;
  const file=$("photo").files[0];if(!file)return;
  if(file.size>8*1024*1024)return alert("Please choose an image smaller than 8 MB.");
  if(!file.type.startsWith("image/"))return alert("Please choose an image file.");
  $("uploadButton").disabled=true;$("uploadButton").textContent="Uploading…";
  const safeName=file.name.toLowerCase().replace(/[^a-z0-9._-]/g,"-");
  const path=`${currentUser.id}/${crypto.randomUUID()}-${safeName}`;
  const {error:uploadError}=await client.storage.from("culala-photos").upload(path,file,{contentType:file.type,upsert:false});
  if(uploadError){alert(uploadError.message);$("uploadButton").disabled=false;$("uploadButton").innerHTML='Share my memory <span>→</span>';return;}
  const {error:rowError}=await client.from("photos").insert({caption:$("caption").value.trim(),storage_path:path,user_id:currentUser.id,user_email:currentUser.email});
  if(rowError){await client.storage.from("culala-photos").remove([path]);alert(rowError.message);}
  else{$("uploadForm").reset();$("fileName").textContent="JPG, PNG, WEBP or GIF · up to 8 MB";await refreshGallery();}
  $("uploadButton").disabled=!currentUser;$("uploadButton").innerHTML='Share my memory <span>→</span>';
});
