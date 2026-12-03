begin;
insert into auth.users values('10000000-0000-4000-8000-000000000001'),('10000000-0000-4000-8000-000000000002'),('10000000-0000-4000-8000-000000000003');
insert into habitat_private.user_roles values('10000000-0000-4000-8000-000000000003','admin');
insert into public.communes values(99,'QA isolated commune');
insert into public.properties(id,commune_id,slug,title,price_uf,usable_m2,total_m2,bedrooms,bathrooms,latitude,longitude,published) values
('90000000-0000-4000-8000-000000000001',99,'qa-published','QA published',4000,50,55,2,1,-33.4,-70.6,true),
('90000000-0000-4000-8000-000000000002',99,'qa-draft','QA draft',4000,50,55,2,1,-33.4,-70.6,false);
insert into public.property_media(property_id,url,kind) values('90000000-0000-4000-8000-000000000001','qa/public.jpg','image');
insert into storage.objects(bucket_id,name) values('habitat-media','qa/public.jpg'),('habitat-media','qa/private.jpg');
set local role anon;
do $$ begin
 if (select count(*) from public.properties where slug like 'qa-%') <> 1 then raise exception 'Anonymous draft leak'; end if;
 if (select count(*) from public.property_catalog where id::text like '90000000%') <> 1 then raise exception 'View bypasses RLS'; end if;
 if (select count(*) from storage.objects where name like 'qa/%') <> 1 then raise exception 'Storage draft leak'; end if;
 begin insert into public.favorites values('10000000-0000-4000-8000-000000000001','90000000-0000-4000-8000-000000000001',now()); raise exception 'Anonymous write allowed'; exception when insufficient_privilege then null; end;
 begin insert into public.inquiries(user_id,property_id,kind) values('10000000-0000-4000-8000-000000000001','90000000-0000-4000-8000-000000000001','visit'); raise exception 'Anonymous inquiry allowed'; exception when insufficient_privilege then null; end;
 begin update public.properties set price_uf=1; raise exception 'Anonymous commercial write allowed'; exception when insufficient_privilege then null; end;
 begin insert into storage.objects(bucket_id,name) values('habitat-media','qa/attack'); raise exception 'Anonymous storage write allowed'; exception when insufficient_privilege then null; end;
end $$;
reset role;
set local request.jwt.claim.sub='10000000-0000-4000-8000-000000000001';
set local role authenticated;
insert into public.favorites(user_id,property_id) values(auth.uid(),'90000000-0000-4000-8000-000000000001');
insert into public.inquiries(user_id,property_id,kind,message) values(auth.uid(),'90000000-0000-4000-8000-000000000001','information','QA request');
do $$ begin
 if public.is_habitat_admin() then raise exception 'False admin'; end if;
 begin insert into habitat_private.user_roles values(auth.uid(),'admin'); raise exception 'Self promotion allowed'; exception when insufficient_privilege then null; end;
 perform set_config('request.jwt.claims','{"user_metadata":{"role":"admin"},"app_metadata":{"role":"admin"}}',true);
 if public.is_habitat_admin() then raise exception 'JWT metadata role elevation'; end if;
 begin insert into storage.objects(bucket_id,name) values('habitat-media','qa/user-upload.jpg'); raise exception 'Nonadmin storage upload'; exception when insufficient_privilege then null; end;
 begin insert into public.inquiries(user_id,property_id,kind,status) values(auth.uid(),'90000000-0000-4000-8000-000000000001','visit','scheduled'); raise exception 'Status spoof allowed'; exception when insufficient_privilege then null; end;
 begin insert into public.inquiries(user_id,property_id,kind) values('10000000-0000-4000-8000-000000000002','90000000-0000-4000-8000-000000000001','visit'); raise exception 'Ownership spoof allowed'; exception when insufficient_privilege then null; end;
 begin insert into public.favorites(user_id,property_id) values(auth.uid(),'90000000-0000-4000-8000-000000000002'); raise exception 'Draft favorite allowed'; exception when insufficient_privilege then null; end;
 update public.inquiries set status='contacted' where message='QA request';
 if exists(select 1 from public.inquiries where message='QA request' and status<>'new') then raise exception 'Owner changed status'; end if;
 update public.properties set price_uf=1 where slug='qa-published';
 if exists(select 1 from public.properties where slug='qa-published' and price_uf<>4000) then raise exception 'User commercial write'; end if;
end $$;
reset role;
set local request.jwt.claim.sub='10000000-0000-4000-8000-000000000002';
set local role authenticated;
do $$ begin
 if exists(select 1 from public.favorites where user_id<>'10000000-0000-4000-8000-000000000002') then raise exception 'Favorites leak'; end if;
 if exists(select 1 from public.inquiries where message='QA request') then raise exception 'Inquiry leak'; end if;
 if exists(select 1 from public.inquiry_events) then raise exception 'Event leak'; end if;
 delete from public.favorites where user_id='10000000-0000-4000-8000-000000000001';
end $$;
reset role;
set local request.jwt.claim.sub='10000000-0000-4000-8000-000000000003';
set local role authenticated;
do $$ begin
 if not public.is_habitat_admin() then raise exception 'Admin denied'; end if;
 begin update public.inquiries set status='scheduled' where message='QA request'; raise exception 'Invalid transition allowed'; exception when raise_exception then if SQLERRM <> 'Invalid inquiry transition' then raise; end if; end;
end $$;
update public.inquiries set status='contacted' where message='QA request';
update public.inquiries set status='scheduled' where message='QA request';
insert into storage.objects(bucket_id,name) values('habitat-media','qa/admin-upload.jpg');
update storage.objects set name='qa/admin-replaced.jpg' where name='qa/admin-upload.jpg';
delete from storage.objects where name='qa/admin-replaced.jpg';
reset role;
do $$ begin
 if (select count(*) from public.favorites where user_id='10000000-0000-4000-8000-000000000001') <> 1 then raise exception 'Cross user deletion'; end if;
 if (select count(*) from public.inquiry_events e join public.inquiries i on i.id=e.inquiry_id where i.message='QA request') <> 3 then raise exception 'Audit trail incomplete'; end if;
end $$;
rollback;
